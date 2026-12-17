-- M24: Room allocation board, guest folio, charge-to-room POS

-- Room type configuration (rates & capacity rules)
alter table public.room_types
  add column if not exists description text,
  add column if not exists included_guests int not null default 2 check (included_guests > 0),
  add column if not exists extra_adult_minor bigint not null default 0 check (extra_adult_minor >= 0),
  add column if not exists extra_child_minor bigint not null default 0 check (extra_child_minor >= 0),
  add column if not exists standard_check_in time not null default '14:00',
  add column if not exists standard_check_out time not null default '12:00',
  add column if not exists amenities jsonb not null default '[]'::jsonb,
  add column if not exists is_active boolean not null default true;

alter table public.hotel_rooms
  add column if not exists display_name text,
  add column if not exists is_active boolean not null default true,
  add column if not exists housekeeping_status text not null default 'ready'
    check (housekeeping_status in ('ready', 'cleaning_required', 'in_progress', 'maintenance'));

alter table public.hotel_rooms drop constraint if exists hotel_rooms_status_check;
alter table public.hotel_rooms
  add constraint hotel_rooms_status_check
  check (status in ('available', 'occupied', 'cleaning', 'maintenance', 'out_of_service'));

alter table public.hotel_stays
  add column if not exists adults int not null default 1 check (adults > 0),
  add column if not exists children int not null default 0 check (children >= 0),
  add column if not exists guest_phone text,
  add column if not exists guest_email text,
  add column if not exists booking_source text,
  add column if not exists special_requests text,
  add column if not exists booking_ref text,
  add column if not exists expected_arrival time,
  add column if not exists expected_departure time,
  add column if not exists checked_in_at timestamptz,
  add column if not exists checked_out_at timestamptz;

create unique index if not exists hotel_stays_booking_ref_uidx
  on public.hotel_stays (booking_ref)
  where booking_ref is not null;

alter table public.housekeeping_tasks
  add column if not exists assigned_to uuid references auth.users (id) on delete set null;

create table if not exists public.guest_folios (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  stay_id uuid not null unique references public.hotel_stays (id) on delete restrict,
  status text not null default 'open' check (status in ('open', 'closed')),
  opened_at timestamptz not null default timezone('utc', now()),
  closed_at timestamptz,
  constraint guest_folios_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict
);

create table if not exists public.folio_lines (
  id uuid primary key default gen_random_uuid(),
  folio_id uuid not null references public.guest_folios (id) on delete cascade,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  entry_type text not null check (entry_type in ('room_charge', 'service_charge', 'payment', 'discount', 'adjustment', 'deposit')),
  amount_minor bigint not null,
  description text not null,
  business_division text,
  source_branch_id uuid references public.branches (id) on delete set null,
  source_sale_id uuid unique references public.sales (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index folio_lines_folio_idx on public.folio_lines (folio_id, created_at);

alter table public.guest_folios enable row level security;
alter table public.folio_lines enable row level security;

create policy guest_folios_select on public.guest_folios
  for select to authenticated using (public.can_access_branch(branch_id));

create policy folio_lines_select on public.folio_lines
  for select to authenticated using (public.can_access_branch(branch_id));

grant select on public.guest_folios to authenticated;
grant select on public.folio_lines to authenticated;

-- Seed 14 rooms for Hotel Main when empty
do $$
declare
  v_hotel_branch uuid := '33333333-3333-4333-8333-333333333304';
  v_org uuid := '11111111-1111-4111-8111-111111111111';
  v_biz uuid := '22222222-2222-4222-8222-222222222203';
  v_type_id uuid;
  n int;
begin
  if (select count(*) from public.hotel_rooms where branch_id = v_hotel_branch) > 0 then
    return;
  end if;

  insert into public.room_types (
    organization_id, business_id, branch_id, name, base_rate_minor, max_guests,
    included_guests, description
  )
  values (
    v_org, v_biz, v_hotel_branch, 'Standard', 350000, 4, 2,
    'Boutique standard room'
  )
  returning id into v_type_id;

  for n in 1..14 loop
    insert into public.hotel_rooms (
      organization_id, business_id, branch_id, room_type_id, room_number, display_name
    )
    values (
      v_org, v_biz, v_hotel_branch, v_type_id,
      (100 + n)::text,
      'Room ' || (100 + n)::text
    );
  end loop;
end;
$$;

create or replace function public._hotel_folio_balance(p_folio_id uuid)
returns bigint
language sql
stable
as $$
  select coalesce(sum(amount_minor), 0)::bigint from public.folio_lines where folio_id = p_folio_id;
$$;

create or replace function public._hotel_booking_ref()
returns text
language sql
as $$
  select 'GE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

create or replace function public.hotel_room_allocation_board(
  p_branch_id uuid,
  p_on_date date default current_date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rooms jsonb;
  v_stats jsonb;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if not public.can_access_branch(p_branch_id) then raise exception 'branch access denied'; end if;

  select coalesce(jsonb_agg(room_row order by (room_row->>'sort_key')), '[]'::jsonb)
  into v_rooms
  from (
    select jsonb_build_object(
      'room_id', r.id,
      'room_number', r.room_number,
      'display_name', coalesce(r.display_name, r.room_number),
      'room_type_id', rt.id,
      'room_type_name', rt.name,
      'max_guests', rt.max_guests,
      'base_rate_minor', rt.base_rate_minor,
      'physical_status', r.status,
      'housekeeping_status', r.housekeeping_status,
      'is_active', r.is_active,
      'stay_id', s.id,
      'booking_ref', s.booking_ref,
      'guest_name', s.guest_name,
      'adults', s.adults,
      'children', s.children,
      'check_in', s.check_in,
      'check_out', s.check_out,
      'stay_status', s.status,
      'folio_id', f.id,
      'balance_minor', case when f.id is not null then public._hotel_folio_balance(f.id) else 0 end,
      'display_status', case
        when r.status in ('maintenance', 'out_of_service') or r.housekeeping_status = 'maintenance' then 'maintenance'
        when r.status = 'cleaning' or r.housekeeping_status in ('cleaning_required', 'in_progress') then 'cleaning'
        when s.id is not null and s.status = 'checked_in'
          and p_on_date >= s.check_in and p_on_date < s.check_out then 'occupied'
        when s.id is not null and s.status in ('confirmed', 'checked_in')
          and p_on_date >= s.check_in and p_on_date < s.check_out then 'reserved'
        else 'available'
      end,
      'sort_key', lpad(r.room_number, 8, '0')
    ) as room_row
    from public.hotel_rooms r
    join public.room_types rt on rt.id = r.room_type_id
    left join lateral (
      select st.*
      from public.hotel_stays st
      where st.room_id = r.id
        and st.status in ('confirmed', 'checked_in')
        and daterange(st.check_in, st.check_out, '[)') @> p_on_date
      order by case when st.status = 'checked_in' then 0 else 1 end, st.check_in
      limit 1
    ) s on true
    left join public.guest_folios f on f.stay_id = s.id and f.status = 'open'
    where r.branch_id = p_branch_id and r.is_active = true
  ) q;

  select jsonb_build_object(
    'total_rooms', cnt.total,
    'available', cnt.avail,
    'occupied', cnt.occ,
    'reserved', cnt.res,
    'cleaning', cnt.clean,
    'maintenance', cnt.maint,
    'checked_in_guests', cnt.guests,
    'occupancy_rate', case when cnt.total > 0 then round((cnt.occ::numeric / cnt.total::numeric) * 100, 1) else 0 end,
    'arrivals_today', cnt.arrivals
  )
  into v_stats
  from (
    select
      count(*)::int as total,
      count(*) filter (where (elem->>'display_status') = 'available')::int as avail,
      count(*) filter (where (elem->>'display_status') = 'occupied')::int as occ,
      count(*) filter (where (elem->>'display_status') = 'reserved')::int as res,
      count(*) filter (where (elem->>'display_status') = 'cleaning')::int as clean,
      count(*) filter (where (elem->>'display_status') = 'maintenance')::int as maint,
      coalesce(sum(
        case when (elem->>'display_status') = 'occupied'
          then coalesce((elem->>'adults')::int, 0) + coalesce((elem->>'children')::int, 0)
          else 0 end
      ), 0)::int as guests,
      (
        select count(*)::int from public.hotel_stays st
        where st.branch_id = p_branch_id
          and st.status in ('confirmed', 'checked_in')
          and st.check_in = p_on_date
      ) as arrivals
    from jsonb_array_elements(v_rooms) elem
  ) cnt;

  return jsonb_build_object('on_date', p_on_date, 'stats', v_stats, 'rooms', v_rooms);
end;
$$;

create or replace function public.hotel_create_reservation(
  p_branch_id uuid,
  p_room_id uuid,
  p_guest_name text,
  p_check_in date,
  p_check_out date,
  p_adults int default 1,
  p_children int default 0,
  p_guest_phone text default null,
  p_guest_email text default null,
  p_customer_id uuid default null,
  p_booking_source text default null,
  p_special_requests text default null,
  p_expected_arrival time default null,
  p_expected_departure time default null,
  p_check_in_now boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_room public.hotel_rooms;
  v_type public.room_types;
  v_stay_id uuid;
  v_folio_id uuid;
  v_ref text;
  v_nights int;
  v_room_total bigint;
  v_extra bigint;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.calendar.manage');
  if p_check_out <= p_check_in then raise exception 'invalid stay dates'; end if;
  if p_adults + p_children >
    (select rt.max_guests from public.room_types rt join public.hotel_rooms r on r.room_type_id = rt.id where r.id = p_room_id)
  then
    raise exception 'guest count exceeds room capacity';
  end if;

  select r.* into v_room
  from public.hotel_rooms r
  where r.id = p_room_id and r.branch_id = p_branch_id
  for update;

  if not found then raise exception 'room not found'; end if;
  select * into v_type from public.room_types where id = v_room.room_type_id;

  if exists (
    select 1 from public.hotel_stays s
    where s.room_id = p_room_id
      and s.status in ('confirmed', 'checked_in')
      and daterange(s.check_in, s.check_out, '[)') && daterange(p_check_in, p_check_out, '[)')
  ) then
    raise exception 'room not available for selected dates';
  end if;

  v_ref := public._hotel_booking_ref();
  v_nights := (p_check_out - p_check_in);

  insert into public.hotel_stays (
    organization_id, business_id, branch_id, room_id, customer_id, guest_name,
    check_in, check_out, status, adults, children, guest_phone, guest_email,
    booking_source, special_requests, booking_ref, expected_arrival, expected_departure
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_room_id, p_customer_id,
    trim(p_guest_name), p_check_in, p_check_out,
    case when p_check_in_now then 'checked_in' else 'confirmed' end,
    p_adults, p_children, p_guest_phone, p_guest_email,
    p_booking_source, p_special_requests, v_ref, p_expected_arrival, p_expected_departure
  )
  returning id into v_stay_id;

  insert into public.guest_folios (organization_id, business_id, branch_id, stay_id)
  values (v_branch.organization_id, v_branch.business_id, p_branch_id, v_stay_id)
  returning id into v_folio_id;

  v_extra := greatest(0, p_adults - v_type.included_guests) * v_type.extra_adult_minor
    + greatest(0, p_children) * v_type.extra_child_minor;
  v_room_total := v_type.base_rate_minor * v_nights + v_extra * v_nights;

  insert into public.folio_lines (
    folio_id, organization_id, business_id, branch_id, entry_type, amount_minor, description, business_division, created_by
  )
  values (
    v_folio_id, v_branch.organization_id, v_branch.business_id, p_branch_id,
    'room_charge', v_room_total,
  format('Room %s · %s night(s)', v_room.room_number, v_nights), 'hotel', auth.uid()
  );

  if p_check_in_now then
    update public.hotel_stays set checked_in_at = timezone('utc', now()) where id = v_stay_id;
    update public.hotel_rooms set status = 'occupied', housekeeping_status = 'ready' where id = p_room_id;
  end if;

  perform public.write_audit_log(
    v_branch.organization_id, p_branch_id, 'hotel.reservation.create', 'hotel_stay', v_stay_id,
    jsonb_build_object('booking_ref', v_ref, 'check_in_now', p_check_in_now)
  );

  return v_stay_id;
end;
$$;

create or replace function public.hotel_check_in_stay(p_stay_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  perform public.assert_branch_capability(v_stay.branch_id, 'module.calendar.manage');
  if v_stay.status <> 'confirmed' then raise exception 'stay cannot check in'; end if;

  update public.hotel_stays
  set status = 'checked_in', checked_in_at = timezone('utc', now())
  where id = p_stay_id;

  update public.hotel_rooms set status = 'occupied' where id = v_stay.room_id;
end;
$$;

create or replace function public.hotel_check_out_stay(
  p_stay_id uuid,
  p_payment_method text default 'cash',
  p_payment_minor bigint default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_folio public.guest_folios;
  v_bal bigint;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  perform public.assert_branch_capability(v_stay.branch_id, 'module.calendar.manage');

  select * into v_folio from public.guest_folios where stay_id = p_stay_id for update;
  v_bal := public._hotel_folio_balance(v_folio.id);

  if v_bal > 0 then
    if p_payment_minor is null or p_payment_minor < v_bal then
      raise exception 'outstanding balance must be settled';
    end if;
    if p_payment_method not in ('cash', 'card', 'transfer', 'other') then
      raise exception 'invalid payment method';
    end if;
    insert into public.folio_lines (
      folio_id, organization_id, business_id, branch_id, entry_type, amount_minor, description, created_by
    )
    values (
      v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
      'payment', -p_payment_minor,
      format('Checkout payment (%s)', p_payment_method), auth.uid()
    );
  end if;

  update public.guest_folios set status = 'closed', closed_at = timezone('utc', now()) where id = v_folio.id;
  update public.hotel_stays
  set status = 'checked_out', checked_out_at = timezone('utc', now())
  where id = p_stay_id;

  update public.hotel_rooms
  set status = 'cleaning', housekeeping_status = 'cleaning_required'
  where id = v_stay.room_id;

  insert into public.housekeeping_tasks (
    organization_id, business_id, branch_id, room_id, status, notes
  )
  select v_stay.organization_id, v_stay.business_id, v_stay.branch_id, v_stay.room_id,
    'pending', 'Post checkout cleaning'
  where not exists (
    select 1 from public.housekeeping_tasks t
    where t.room_id = v_stay.room_id and t.status <> 'done'
  );
end;
$$;

create or replace function public.hotel_cancel_stay(p_stay_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  perform public.assert_branch_capability(v_stay.branch_id, 'module.calendar.manage');
  if v_stay.status = 'checked_in' then raise exception 'cannot cancel checked-in stay'; end if;

  update public.hotel_stays set status = 'cancelled' where id = p_stay_id;
  update public.guest_folios set status = 'closed', closed_at = timezone('utc', now())
  where stay_id = p_stay_id and status = 'open';
end;
$$;

create or replace function public.pos_charge_to_room(
  p_stay_id uuid,
  p_source_branch_id uuid,
  p_lines jsonb,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_folio public.guest_folios;
  v_sale_id uuid;
  v_source_branch public.branches;
  v_division text;
  v_total bigint := 0;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  if v_stay.status <> 'checked_in' then raise exception 'room not checked in'; end if;

  select * into v_folio from public.guest_folios where stay_id = p_stay_id and status = 'open' for update;
  if not found then raise exception 'folio closed'; end if;

  v_source_branch := public.assert_branch_capability(p_source_branch_id, 'module.pos.use');
  select division into v_division from public.businesses where id = v_source_branch.business_id;

  if p_idempotency_key is not null then
    select id into v_sale_id from public.sales where idempotency_key = p_idempotency_key;
  end if;

  if v_sale_id is null then
    select public.checkout_sale(
      p_source_branch_id,
      v_stay.customer_id,
      p_lines,
      'other',
      p_idempotency_key
    ) into v_sale_id;
    delete from public.payments where sale_id = v_sale_id;
  end if;

  select total_minor into v_total from public.sales where id = v_sale_id;

  insert into public.folio_lines (
    folio_id, organization_id, business_id, branch_id, entry_type, amount_minor,
    description, business_division, source_branch_id, source_sale_id, created_by
  )
  values (
    v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
    'service_charge', v_total,
    format('POS charge · %s', v_source_branch.name), v_division,
    p_source_branch_id, v_sale_id, auth.uid()
  );

  return v_sale_id;
end;
$$;

create or replace function public.hotel_list_chargeable_stays(p_hotel_branch_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'stay_id', s.id,
    'room_number', r.room_number,
    'guest_name', s.guest_name,
    'adults', s.adults,
    'children', s.children,
    'balance_minor', public._hotel_folio_balance(f.id)
  ) order by r.room_number), '[]'::jsonb)
  from public.hotel_stays s
  join public.hotel_rooms r on r.id = s.room_id
  join public.guest_folios f on f.stay_id = s.id and f.status = 'open'
  where s.branch_id = p_hotel_branch_id and s.status = 'checked_in';
$$;

create or replace function public.hotel_mark_room_ready(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.hotel_rooms;
begin
  select * into v_room from public.hotel_rooms where id = p_room_id for update;
  if not found then raise exception 'room not found'; end if;
  perform public.assert_branch_capability(v_room.branch_id, 'module.calendar.manage');

  update public.hotel_rooms
  set status = 'available', housekeeping_status = 'ready'
  where id = p_room_id;

  update public.housekeeping_tasks
  set status = 'done', completed_at = timezone('utc', now()), assigned_to = auth.uid()
  where room_id = p_room_id and status <> 'done';
end;
$$;

create or replace function public.hotel_update_room_settings(
  p_room_id uuid,
  p_room_number text default null,
  p_display_name text default null,
  p_room_type_id uuid default null,
  p_is_active boolean default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.hotel_rooms;
begin
  select * into v_room from public.hotel_rooms where id = p_room_id for update;
  if not found then raise exception 'room not found'; end if;
  perform public.assert_branch_capability(v_room.branch_id, 'module.catalog.manage');

  update public.hotel_rooms
  set room_number = coalesce(nullif(trim(p_room_number), ''), room_number),
      display_name = coalesce(nullif(trim(p_display_name), ''), display_name),
      room_type_id = coalesce(p_room_type_id, room_type_id),
      is_active = coalesce(p_is_active, is_active)
  where id = p_room_id;
end;
$$;

create or replace function public.hotel_update_room_type_settings(
  p_room_type_id uuid,
  p_payload jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rt public.room_types;
begin
  select * into v_rt from public.room_types where id = p_room_type_id for update;
  if not found then raise exception 'room type not found'; end if;
  perform public.assert_branch_capability(v_rt.branch_id, 'module.catalog.manage');

  update public.room_types
  set name = coalesce(p_payload->>'name', name),
      description = coalesce(p_payload->>'description', description),
      base_rate_minor = coalesce((p_payload->>'base_rate_minor')::bigint, base_rate_minor),
      max_guests = coalesce((p_payload->>'max_guests')::int, max_guests),
      included_guests = coalesce((p_payload->>'included_guests')::int, included_guests),
      extra_adult_minor = coalesce((p_payload->>'extra_adult_minor')::bigint, extra_adult_minor),
      extra_child_minor = coalesce((p_payload->>'extra_child_minor')::bigint, extra_child_minor),
      amenities = coalesce(p_payload->'amenities', amenities),
      is_active = coalesce((p_payload->>'is_active')::boolean, is_active)
  where id = p_room_type_id;
end;
$$;

create or replace function public.hotel_folio_detail(p_stay_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'stay', row_to_json(s),
    'room_number', r.room_number,
    'folio_id', f.id,
    'balance_minor', public._hotel_folio_balance(f.id),
    'lines', (
      select coalesce(jsonb_agg(row_to_json(l) order by l.created_at), '[]'::jsonb)
      from public.folio_lines l where l.folio_id = f.id
    )
  )
  from public.hotel_stays s
  join public.hotel_rooms r on r.id = s.room_id
  join public.guest_folios f on f.stay_id = s.id
  where s.id = p_stay_id
    and public.can_access_branch(s.branch_id);
$$;

grant execute on function public.hotel_room_allocation_board(uuid, date) to authenticated;
grant execute on function public.hotel_create_reservation(uuid, uuid, text, date, date, int, int, text, text, uuid, text, text, time, time, boolean) to authenticated;
grant execute on function public.hotel_check_in_stay(uuid) to authenticated;
grant execute on function public.hotel_check_out_stay(uuid, text, bigint) to authenticated;
grant execute on function public.hotel_cancel_stay(uuid) to authenticated;
grant execute on function public.pos_charge_to_room(uuid, uuid, jsonb, text) to authenticated;
grant execute on function public.hotel_list_chargeable_stays(uuid) to authenticated;
grant execute on function public.hotel_mark_room_ready(uuid) to authenticated;
grant execute on function public.hotel_update_room_settings(uuid, text, text, uuid, boolean) to authenticated;
grant execute on function public.hotel_update_room_type_settings(uuid, jsonb) to authenticated;
grant execute on function public.hotel_folio_detail(uuid) to authenticated;