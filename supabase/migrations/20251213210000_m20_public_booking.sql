-- M20: Public booking (anon-safe RPCs, no staff capability required)

alter table public.catalog_items
  add column if not exists duration_minutes int not null default 60 check (duration_minutes > 0);

create table public.public_booking_log (
  id uuid primary key default gen_random_uuid(),
  journey text not null check (journey in ('salon', 'reception', 'hotel')),
  branch_id uuid references public.branches (id) on delete set null,
  contact_email text,
  idempotency_key text unique,
  created_at timestamptz not null default timezone('utc', now())
);

create index public_booking_log_email_created_idx
  on public.public_booking_log (contact_email, created_at desc);

alter table public.public_booking_log enable row level security;

create or replace function public.resolve_branch_by_code(p_branch_code text)
returns public.branches
language sql
stable
security definer
set search_path = public
as $$
  select * from public.branches where code = p_branch_code limit 1;
$$;

create or replace function public.public_assert_rate_limit(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  if p_email is null or length(trim(p_email)) < 3 then
    raise exception 'valid email required';
  end if;
  select count(*) into v_count
  from public.public_booking_log
  where contact_email = lower(trim(p_email))
    and created_at > timezone('utc', now()) - interval '1 hour';
  if v_count >= 15 then
    raise exception 'too many requests; try again later';
  end if;
end;
$$;

create or replace function public.upsert_public_customer(
  p_branch public.branches,
  p_full_name text,
  p_email text,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select id into v_id
  from public.customers
  where branch_id = p_branch.id and lower(email) = lower(trim(p_email))
  limit 1;

  if found then
    update public.customers
    set full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
        phone = coalesce(nullif(trim(p_phone), ''), phone),
        updated_at = timezone('utc', now())
    where id = v_id;
    return v_id;
  end if;

  insert into public.customers (
    organization_id, business_id, branch_id, full_name, email, phone
  )
  values (
    p_branch.organization_id, p_branch.business_id, p_branch.id,
    trim(p_full_name), lower(trim(p_email)), nullif(trim(p_phone), '')
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.public_branch_directory()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'code', b.code,
    'name', b.name,
    'division', biz.division
  ) order by b.name), '[]'::jsonb)
  from public.branches b
  join public.businesses biz on biz.id = b.business_id
  where biz.division in ('salon_clinic', 'reception_events', 'hotel');
$$;

create or replace function public.public_list_services(p_branch_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'sku', c.sku,
    'unit_price_minor', c.unit_price_minor,
    'duration_minutes', c.duration_minutes
  ) order by c.name), '[]'::jsonb)
  from public.catalog_items c
  join public.branches b on b.id = c.branch_id
  where b.code = p_branch_code
    and c.is_active = true
    and c.item_type = 'service';
$$;

create or replace function public.public_list_bookable_staff(p_branch_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', m.user_id,
    'display_name', coalesce(p.display_name, split_part(p.email, '@', 1), 'Staff')
  ) order by p.display_name), '[]'::jsonb)
  from public.memberships m
  join public.branches b on b.id = m.branch_id
  join public.profiles p on p.id = m.user_id
  where b.code = p_branch_code and m.status = 'active';
$$;

create or replace function public.public_book_salon_appointment(
  p_branch_code text,
  p_service_id uuid,
  p_staff_user_id uuid,
  p_start_at timestamptz,
  p_full_name text,
  p_email text,
  p_phone text default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_customer_id uuid;
  v_service public.catalog_items;
  v_end timestamptz;
  v_appt_id uuid;
  v_log_id uuid;
begin
  perform public.public_assert_rate_limit(p_email);

  if p_idempotency_key is not null then
    select id into v_log_id from public.public_booking_log where idempotency_key = p_idempotency_key;
    if found then
      return jsonb_build_object('status', 'duplicate', 'idempotency_key', p_idempotency_key);
    end if;
  end if;

  select * into v_branch from public.resolve_branch_by_code(p_branch_code);
  if not found then raise exception 'branch not found'; end if;

  select * into v_service
  from public.catalog_items
  where id = p_service_id and branch_id = v_branch.id and is_active and item_type = 'service';
  if not found then raise exception 'service not available'; end if;

  if not exists (
    select 1 from public.memberships m
    where m.branch_id = v_branch.id and m.user_id = p_staff_user_id and m.status = 'active'
  ) then
    raise exception 'staff not available';
  end if;

  v_customer_id := public.upsert_public_customer(v_branch, p_full_name, p_email, p_phone);
  v_end := p_start_at + make_interval(mins => v_service.duration_minutes);

  insert into public.appointments (
    organization_id, business_id, branch_id, catalog_item_id, staff_user_id,
    customer_id, start_at, end_at, notes
  )
  values (
    v_branch.organization_id, v_branch.business_id, v_branch.id, v_service.id,
    p_staff_user_id, v_customer_id, p_start_at, v_end, 'Public online booking'
  )
  returning id into v_appt_id;

  insert into public.public_booking_log (journey, branch_id, contact_email, idempotency_key)
  values ('salon', v_branch.id, lower(trim(p_email)), p_idempotency_key)
  returning id into v_log_id;

  return jsonb_build_object('status', 'confirmed', 'appointment_id', v_appt_id);
end;
$$;

create or replace function public.public_submit_reception_inquiry(
  p_branch_code text default 'reception_main',
  p_contact_name text default null,
  p_email text default null,
  p_phone text default null,
  p_event_date date default null,
  p_guest_count int default null,
  p_requirements text default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_inquiry_id uuid;
begin
  perform public.public_assert_rate_limit(coalesce(p_email, p_contact_name || '@guest.local'));

  if p_idempotency_key is not null and exists (
    select 1 from public.public_booking_log where idempotency_key = p_idempotency_key
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  select * into v_branch from public.resolve_branch_by_code(p_branch_code);
  if not found then raise exception 'branch not found'; end if;

  insert into public.event_inquiries (
    organization_id, business_id, branch_id, contact_name, contact_email, contact_phone,
    event_date, guest_count, requirements, status
  )
  values (
    v_branch.organization_id, v_branch.business_id, v_branch.id, trim(p_contact_name),
    nullif(lower(trim(p_email)), ''), nullif(trim(p_phone), ''),
    p_event_date, p_guest_count, p_requirements, 'inquiry'
  )
  returning id into v_inquiry_id;

  insert into public.public_booking_log (journey, branch_id, contact_email, idempotency_key)
  values ('reception', v_branch.id, lower(trim(coalesce(p_email, ''))), p_idempotency_key);

  return jsonb_build_object('status', 'inquiry', 'inquiry_id', v_inquiry_id);
end;
$$;

create or replace function public.public_hotel_availability(
  p_branch_code text default 'hotel_main',
  p_check_in date default null,
  p_check_out date default null
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'room_type_id', sub.room_type_id,
    'room_type_name', sub.room_type_name,
    'base_rate_minor', sub.base_rate_minor,
    'available_rooms', sub.available_rooms
  ) order by sub.room_type_name), '[]'::jsonb)
  from (
    select
      rt.id as room_type_id,
      rt.name as room_type_name,
      rt.base_rate_minor,
      count(r.id) filter (
        where not exists (
          select 1 from public.hotel_stays s
          where s.room_id = r.id
            and s.status in ('confirmed', 'checked_in')
            and daterange(s.check_in, s.check_out, '[)')
                && daterange(p_check_in, p_check_out, '[)')
        )
      ) as available_rooms
    from public.branches b
    join public.room_types rt on rt.branch_id = b.id
    left join public.hotel_rooms r
      on r.room_type_id = rt.id and r.status = 'available'
    where b.code = p_branch_code
    group by rt.id, rt.name, rt.base_rate_minor
  ) sub;
$$;

create or replace function public.public_book_hotel_stay(
  p_branch_code text,
  p_room_type_id uuid,
  p_check_in date,
  p_check_out date,
  p_guest_name text,
  p_email text,
  p_phone text default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_room_id uuid;
  v_stay_id uuid;
  v_customer_id uuid;
begin
  perform public.public_assert_rate_limit(p_email);

  if p_idempotency_key is not null and exists (
    select 1 from public.public_booking_log where idempotency_key = p_idempotency_key
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  select * into v_branch from public.resolve_branch_by_code(p_branch_code);
  if not found then raise exception 'branch not found'; end if;

  select r.id into v_room_id
  from public.hotel_rooms r
  where r.branch_id = v_branch.id
    and r.room_type_id = p_room_type_id
    and r.status = 'available'
    and not exists (
      select 1 from public.hotel_stays s
      where s.room_id = r.id
        and s.status in ('confirmed', 'checked_in')
        and daterange(s.check_in, s.check_out, '[)') && daterange(p_check_in, p_check_out, '[)')
    )
  order by r.room_number
  limit 1
  for update of r skip locked;

  if v_room_id is null then
    raise exception 'no availability for selected dates';
  end if;

  v_customer_id := public.upsert_public_customer(v_branch, p_guest_name, p_email, p_phone);

  insert into public.hotel_stays (
    organization_id, business_id, branch_id, room_id, customer_id,
    guest_name, check_in, check_out, status
  )
  values (
    v_branch.organization_id, v_branch.business_id, v_branch.id, v_room_id, v_customer_id,
    trim(p_guest_name), p_check_in, p_check_out, 'confirmed'
  )
  returning id into v_stay_id;

  insert into public.public_booking_log (journey, branch_id, contact_email, idempotency_key)
  values ('hotel', v_branch.id, lower(trim(p_email)), p_idempotency_key);

  return jsonb_build_object('status', 'confirmed', 'stay_id', v_stay_id);
end;
$$;

grant execute on function public.public_branch_directory() to anon, authenticated;
grant execute on function public.public_list_services(text) to anon, authenticated;
grant execute on function public.public_list_bookable_staff(text) to anon, authenticated;
grant execute on function public.public_book_salon_appointment(
  text, uuid, uuid, timestamptz, text, text, text, text
) to anon, authenticated;
grant execute on function public.public_submit_reception_inquiry(
  text, text, text, text, date, int, text, text
) to anon, authenticated;
grant execute on function public.public_hotel_availability(text, date, date) to anon, authenticated;
grant execute on function public.public_book_hotel_stay(
  text, uuid, date, date, text, text, text, text
) to anon, authenticated;