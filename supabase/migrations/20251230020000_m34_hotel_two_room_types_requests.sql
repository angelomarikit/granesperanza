-- M34: Two hotel room types and public booking requests handled by customer service.
-- Existing rooms, stays, and financial records are retained.

lock table public.room_types, public.hotel_rooms, public.hotel_stays
  in share row exclusive mode;

do $$
declare
  v_branch public.branches;
  v_base public.room_types;
  v_room public.hotel_rooms;
  v_queen uuid;
  v_suite uuid;
  v_type uuid;
  v_number text;
  v_review int;
begin
  select * into v_branch from public.branches
  where id = '33333333-3333-4333-8333-333333333304';
  if not found then return; end if;

  select * into v_base from public.room_types
  where branch_id = v_branch.id
  order by case name
    when 'Standard' then 0 when 'Queen Deluxe' then 1 when 'Deluxe' then 2
    when 'Queen' then 3 when 'Suite Deluxe' then 4 else 5 end, created_at
  limit 1;

  insert into public.room_types (
    organization_id, business_id, branch_id, name, base_rate_minor,
    max_guests, included_guests, extra_adult_minor, extra_child_minor,
    standard_check_in, standard_check_out, amenities, description,
    extra_bed_allowed, extra_bed_minor, is_active
  )
  select v_branch.organization_id, v_branch.business_id, v_branch.id, t.name,
    coalesce(v_base.base_rate_minor, 350000), t.capacity, t.capacity,
    coalesce(v_base.extra_adult_minor, 0), coalesce(v_base.extra_child_minor, 0),
    coalesce(v_base.standard_check_in, time '14:00'),
    coalesce(v_base.standard_check_out, time '12:00'),
    coalesce(v_base.amenities, '[]'::jsonb),
    format('%s persons; can add 1 extra bed', t.capacity),
    true, coalesce(v_base.extra_bed_minor, 0), true
  from (values ('Queen Deluxe', 2), ('Suite Deluxe', 4)) as t(name, capacity)
  on conflict (branch_id, name) do update
    set max_guests = excluded.max_guests,
        included_guests = excluded.included_guests,
        extra_bed_allowed = true,
        is_active = true,
        description = excluded.description;

  select id into v_queen from public.room_types where branch_id = v_branch.id and name = 'Queen Deluxe';
  select id into v_suite from public.room_types where branch_id = v_branch.id and name = 'Suite Deluxe';

  -- Preserve the original price of any stay that predates price snapshots.
  update public.hotel_stays s
  set quoted_room_minor = public._hotel_current_room_amount(s)
  where s.branch_id = v_branch.id and s.quoted_room_minor is null;

  for v_room in
    select * from public.hotel_rooms where branch_id = v_branch.id order by room_number
  loop
    v_number := v_room.room_number;
    v_type := null;

    if v_room.room_number in ('101','102','103','104','105','106','107','108','109','110','111','112','113','114') then
      if v_room.room_number::int <= 105 then
        v_number := (v_room.room_number::int + 200)::text;
      else
        v_number := (v_room.room_number::int + 295)::text;
      end if;
    end if;

    if v_number in ('301','302','303','304','305','401','402','403','404','405','406','407','408') then
      v_type := v_queen;
    elsif v_number = '409' then
      v_type := v_suite;
    else
      select case when rt.name = 'Suite Deluxe' then v_suite else v_queen end
      into v_type from public.room_types rt where rt.id = v_room.room_type_id;
      if v_room.is_active and not exists (
        select 1 from public.room_types rt
        where rt.id = v_room.room_type_id and rt.name in ('Queen Deluxe', 'Suite Deluxe')
      ) then
        raise exception 'M34: room % has a custom room number; assign it to Queen Deluxe or Suite Deluxe before retrying', v_room.room_number;
      end if;
    end if;

    if v_number <> v_room.room_number and exists (
      select 1 from public.hotel_rooms r
      where r.branch_id = v_branch.id and r.room_number = v_number and r.id <> v_room.id
    ) then
      raise exception 'M34: cannot renumber room % because room % already exists', v_room.room_number, v_number;
    end if;

    update public.hotel_rooms
    set room_number = v_number,
        room_type_id = v_type,
        display_name = case
          when v_number <> v_room.room_number
            and (v_room.display_name is null or v_room.display_name in (v_room.room_number, 'Room ' || v_room.room_number))
          then 'Room ' || v_number
          else v_room.display_name
        end
    where id = v_room.id;
  end loop;

  if not exists (select 1 from public.hotel_rooms where branch_id = v_branch.id) then
    insert into public.hotel_rooms (organization_id, business_id, branch_id, room_type_id, room_number, display_name)
    select v_branch.organization_id, v_branch.business_id, v_branch.id,
      case when n = 409 then v_suite else v_queen end, n::text, 'Room ' || n::text
    from (
      select generate_series(301, 305) as n
      union all select generate_series(401, 409)
    ) rooms;
  end if;

  update public.room_types set is_active = false
  where branch_id = v_branch.id and id not in (v_queen, v_suite) and is_active;

  select count(*) into v_review
  from public.hotel_stays s
  join public.hotel_rooms r on r.id = s.room_id
  join public.room_types rt on rt.id = r.room_type_id
  where s.branch_id = v_branch.id and s.status in ('inquiry', 'confirmed', 'checked_in')
    and s.adults + s.children > rt.max_guests + s.extra_beds;

  if v_review > 0 then
    raise notice 'M34: % existing stay(s) exceed the new room capacity; review these stays', v_review;
  end if;

  perform public.write_audit_log(
    v_branch.organization_id, v_branch.id, 'hotel.inventory.m34', 'branch', v_branch.id,
    jsonb_build_object('room_types', jsonb_build_array('Queen Deluxe', 'Suite Deluxe'),
                       'existing_stays_to_review', v_review)
  );
end;
$$;

create or replace function public._hotel_enforce_two_room_types()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.branch_id <> '33333333-3333-4333-8333-333333333304' then return new; end if;
  if tg_table_name = 'room_types' then
    if new.is_active and new.name not in ('Queen Deluxe', 'Suite Deluxe') then
      raise exception 'Hotel Main offers only Queen Deluxe and Suite Deluxe';
    end if;
    if new.name in ('Queen Deluxe', 'Suite Deluxe') and new.is_active then
      if new.max_guests <> (case when new.name = 'Queen Deluxe' then 2 else 4 end)
         or new.included_guests <> new.max_guests
         or not new.extra_bed_allowed then
        raise exception 'Queen Deluxe accommodates 2 persons and Suite Deluxe accommodates 4 persons; each allows 1 extra bed';
      end if;
    end if;
  else
    if new.is_active and not exists (
      select 1 from public.room_types rt
      where rt.id = new.room_type_id and rt.branch_id = new.branch_id
        and rt.is_active and rt.name in ('Queen Deluxe', 'Suite Deluxe')
    ) then
      raise exception 'active hotel rooms must be Queen Deluxe or Suite Deluxe';
    end if;
  end if;
  return new;
end;
$$;

create trigger room_types_enforce_two_types
before insert or update on public.room_types
for each row execute function public._hotel_enforce_two_room_types();

create trigger hotel_rooms_enforce_two_types
before insert or update of room_type_id, is_active, branch_id on public.hotel_rooms
for each row execute function public._hotel_enforce_two_room_types();

-- Keep older clients from listing retired room types.
do $$
declare
  v_def text;
begin
  select pg_get_functiondef('public.public_hotel_availability(text,date,date)'::regprocedure) into v_def;
  if position('where b.code = p_branch_code' in v_def) = 0 then
    raise exception 'M34: unexpected public hotel availability definition';
  end if;
  v_def := replace(v_def, 'where b.code = p_branch_code',
    'where b.code = p_branch_code and (b.id <> ''33333333-3333-4333-8333-333333333304'' or rt.is_active)');
  execute v_def;
end;
$$;

create table public.hotel_booking_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  room_type_id uuid not null references public.room_types(id) on delete restrict,
  room_type_name text not null,
  check_in date not null,
  check_out date not null,
  guests int not null check (guests > 0),
  extra_beds int not null default 0 check (extra_beds in (0, 1)),
  guest_name text not null check (char_length(btrim(guest_name)) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  phone text check (phone is null or char_length(phone) <= 50),
  customer_note text check (customer_note is null or char_length(customer_note) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'allocated', 'cancelled')),
  hotel_stay_id uuid unique references public.hotel_stays(id) on delete restrict,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid,
  cancellation_reason text,
  foreign key (branch_id, organization_id) references public.branches(id, organization_id),
  foreign key (branch_id, business_id) references public.branches(id, business_id),
  check (check_out > check_in),
  check ((status = 'allocated') = (hotel_stay_id is not null))
);

create index hotel_booking_requests_branch_status_idx
  on public.hotel_booking_requests(branch_id, status, check_in);

alter table public.hotel_booking_requests enable row level security;
revoke all on public.hotel_booking_requests from public, anon, authenticated;
grant select on public.hotel_booking_requests to authenticated;
grant all on public.hotel_booking_requests to service_role;

create policy hotel_booking_requests_select on public.hotel_booking_requests
for select to authenticated
using (
  public.branch_has_capability(branch_id, 'module.calendar.manage')
  or public.branch_has_capability(branch_id, 'module.pos.use')
);

create or replace function public.public_request_hotel_stay(
  p_room_type text,
  p_check_in date,
  p_check_out date,
  p_guest_name text,
  p_email text,
  p_idempotency_key text,
  p_phone text default null,
  p_guests int default 1,
  p_extra_beds int default 0,
  p_customer_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_type public.room_types;
  v_existing public.hotel_booking_requests;
  v_id uuid;
  v_note text := nullif(btrim(p_customer_note), '');
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 1 and 200 then
    raise exception 'invalid booking request';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('hotel-request:' || p_idempotency_key, 0));

  select * into v_existing from public.hotel_booking_requests
  where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.room_type_name is distinct from p_room_type
       or v_existing.check_in is distinct from p_check_in
       or v_existing.check_out is distinct from p_check_out
       or v_existing.guest_name is distinct from btrim(p_guest_name)
       or v_existing.email is distinct from lower(btrim(p_email))
       or v_existing.phone is distinct from nullif(btrim(p_phone), '')
       or v_existing.guests is distinct from p_guests
       or v_existing.extra_beds is distinct from p_extra_beds
       or v_existing.customer_note is distinct from v_note then
      raise exception 'this request key was already used for a different booking';
    end if;
    return jsonb_build_object('status', 'requested');
  end if;

  if p_room_type is null or p_room_type not in ('Queen Deluxe', 'Suite Deluxe') then
    raise exception 'select Queen Deluxe or Suite Deluxe';
  end if;
  if p_check_in is null or p_check_out is null or p_check_out <= p_check_in then
    raise exception 'choose a check-out date after your check-in date';
  end if;
  if p_check_in < (now() at time zone 'Asia/Manila')::date then
    raise exception 'choose a check-in date of today or later';
  end if;
  if p_guest_name is null or char_length(btrim(p_guest_name)) not between 1 and 200 then
    raise exception 'enter a guest name of up to 200 characters';
  end if;
  if p_email is null or char_length(btrim(p_email)) > 320
     or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'enter a valid email address';
  end if;
  if char_length(coalesce(btrim(p_phone), '')) > 50 then
    raise exception 'phone number is too long';
  end if;
  if char_length(coalesce(v_note, '')) > 1000 then
    raise exception 'note must be 1000 characters or fewer';
  end if;

  select * into v_branch from public.branches
  where id = '33333333-3333-4333-8333-333333333304';
  if not found then raise exception 'hotel not found'; end if;

  select * into v_type from public.room_types
  where branch_id = v_branch.id and name = p_room_type and is_active;
  if not found then raise exception 'room type not found'; end if;

  if p_extra_beds is null or p_extra_beds not between 0 and 1 then
    raise exception 'you can request one extra bed';
  end if;
  if p_guests is null or p_guests < 1 or p_guests > v_type.max_guests + p_extra_beds then
    raise exception '% accommodates % persons, plus 1 person with an extra bed', v_type.name, v_type.max_guests;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('hotel-request-email:' || lower(btrim(p_email)), 0));
  perform public.public_assert_rate_limit(p_email);

  insert into public.hotel_booking_requests (
    organization_id, business_id, branch_id, room_type_id, room_type_name,
    check_in, check_out, guests, extra_beds, guest_name, email, phone,
    customer_note, idempotency_key
  ) values (
    v_branch.organization_id, v_branch.business_id, v_branch.id, v_type.id, v_type.name,
    p_check_in, p_check_out, p_guests, p_extra_beds, btrim(p_guest_name),
    lower(btrim(p_email)), nullif(btrim(p_phone), ''), v_note, p_idempotency_key
  ) returning id into v_id;

  insert into public.public_booking_log(journey, branch_id, contact_email, idempotency_key)
  values ('hotel', v_branch.id, lower(btrim(p_email)), 'hotel-request:' || p_idempotency_key);

  return jsonb_build_object('status', 'requested');
end;
$$;

create or replace function public.hotel_request_available_rooms(p_request_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_req public.hotel_booking_requests;
begin
  select * into v_req from public.hotel_booking_requests where id = p_request_id;
  if not found or not public.branch_has_capability(v_req.branch_id, 'module.calendar.manage') then
    raise exception 'booking request not found or access denied';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object('id', r.id, 'room_number', r.room_number) order by r.room_number)
    from public.hotel_rooms r
    join public.room_types rt on rt.id = r.room_type_id
    where r.branch_id = v_req.branch_id
      and r.room_type_id = v_req.room_type_id
      and rt.is_active and r.is_active
      and r.status = 'available'
      and r.housekeeping_status <> 'maintenance'
      and not exists (
        select 1 from public.hotel_stays s
        where s.room_id = r.id and s.status in ('confirmed', 'checked_in')
          and daterange(s.check_in, s.check_out, '[)') && daterange(v_req.check_in, v_req.check_out, '[)')
      )
  ), '[]'::jsonb);
end;
$$;

create or replace function public.hotel_allocate_booking_request(p_request_id uuid, p_room_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.hotel_booking_requests;
  v_room public.hotel_rooms;
  v_branch public.branches;
  v_customer uuid;
  v_stay uuid;
begin
  select * into v_req from public.hotel_booking_requests where id = p_request_id for update;
  if not found or not public.branch_has_capability(v_req.branch_id, 'module.calendar.manage') then
    raise exception 'booking request not found or access denied';
  end if;
  if v_req.status = 'allocated' then
    if exists (select 1 from public.hotel_stays where id = v_req.hotel_stay_id and room_id = p_room_id) then
      return v_req.hotel_stay_id;
    end if;
    raise exception 'this request already has an assigned room';
  end if;
  if v_req.status <> 'pending' then raise exception 'this request is no longer pending'; end if;

  select * into v_room from public.hotel_rooms
  where id = p_room_id and branch_id = v_req.branch_id for update;
  if not found then raise exception 'room not found in this branch'; end if;
  if v_room.room_type_id <> v_req.room_type_id then
    raise exception 'select a room of the requested room type';
  end if;
  if not v_room.is_active or v_room.status <> 'available' or v_room.housekeeping_status = 'maintenance' then
    raise exception 'room is not available';
  end if;
  perform public._hotel_extra_bed_type(v_room.id, v_req.extra_beds, v_req.guests);

  if exists (
    select 1 from public.hotel_stays s
    where s.room_id = v_room.id and s.status in ('confirmed', 'checked_in')
      and daterange(s.check_in, s.check_out, '[)') && daterange(v_req.check_in, v_req.check_out, '[)')
  ) then
    raise exception 'room is not available for the requested dates';
  end if;

  select * into v_branch from public.branches where id = v_req.branch_id;
  v_customer := public.upsert_public_customer(v_branch, v_req.guest_name, v_req.email, v_req.phone);

  insert into public.hotel_stays (
    organization_id, business_id, branch_id, room_id, customer_id, guest_name,
    check_in, check_out, status, adults, children, guest_phone, guest_email,
    booking_source, booking_ref, extra_beds, customer_note
  ) values (
    v_req.organization_id, v_req.business_id, v_req.branch_id, v_room.id, v_customer,
    v_req.guest_name, v_req.check_in, v_req.check_out, 'confirmed', v_req.guests, 0,
    v_req.phone, v_req.email, 'public', public._hotel_booking_ref(), v_req.extra_beds,
    v_req.customer_note
  ) returning id into v_stay;

  update public.hotel_booking_requests
  set status = 'allocated', hotel_stay_id = v_stay, handled_at = now(), handled_by = auth.uid()
  where id = v_req.id;

  perform public.write_audit_log(
    v_req.organization_id, v_req.branch_id, 'hotel.request.allocate',
    'hotel_booking_request', v_req.id,
    jsonb_build_object('hotel_stay_id', v_stay, 'room_id', v_room.id)
  );
  return v_stay;
end;
$$;

create or replace function public.hotel_cancel_booking_request(p_request_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.hotel_booking_requests;
begin
  select * into v_req from public.hotel_booking_requests where id = p_request_id for update;
  if not found or not public.branch_has_capability(v_req.branch_id, 'module.calendar.manage') then
    raise exception 'booking request not found or access denied';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 1 and 1000 then
    raise exception 'enter a cancellation reason of up to 1000 characters';
  end if;
  if v_req.status = 'cancelled' then return; end if;
  if v_req.status <> 'pending' then
    raise exception 'cancel the assigned hotel stay instead';
  end if;

  update public.hotel_booking_requests
  set status = 'cancelled', cancellation_reason = btrim(p_reason),
      handled_at = now(), handled_by = auth.uid()
  where id = v_req.id;

  perform public.write_audit_log(
    v_req.organization_id, v_req.branch_id, 'hotel.request.cancel',
    'hotel_booking_request', v_req.id, '{}'::jsonb
  );
end;
$$;

revoke all on function public._hotel_enforce_two_room_types() from public, anon, authenticated;
revoke all on function public.public_request_hotel_stay(text,date,date,text,text,text,text,int,int,text) from public, anon, authenticated;
grant execute on function public.public_request_hotel_stay(text,date,date,text,text,text,text,int,int,text) to anon, authenticated, service_role;
revoke all on function public.hotel_request_available_rooms(uuid) from public, anon, authenticated;
revoke all on function public.hotel_allocate_booking_request(uuid,uuid) from public, anon, authenticated;
revoke all on function public.hotel_cancel_booking_request(uuid,text) from public, anon, authenticated;
grant execute on function public.hotel_request_available_rooms(uuid) to authenticated, service_role;
grant execute on function public.hotel_allocate_booking_request(uuid,uuid) to authenticated, service_role;
grant execute on function public.hotel_cancel_booking_request(uuid,text) to authenticated, service_role;

-- Hotel staff can see room type names without catalog management permissions.
create or replace function public.hotel_room_type_labels(p_branch_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.can_access_branch(p_branch_id) then
    raise exception 'branch access denied';
  end if;
  return coalesce((
    select jsonb_object_agg(r.id::text, rt.name)
    from public.hotel_rooms r
    join public.room_types rt on rt.id = r.room_type_id
    where r.branch_id = p_branch_id and rt.branch_id = p_branch_id
  ), '{}'::jsonb);
end;
$$;
revoke all on function public.hotel_room_type_labels(uuid) from public, anon, authenticated;
grant execute on function public.hotel_room_type_labels(uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
