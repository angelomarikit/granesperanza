-- M30: Hotel rooms 301–305 and 401–409, four room types, and extra beds.
-- Requires owner approval before production. See docs/data/hotel-room-inventory.md.

alter table public.room_types
  add column extra_bed_allowed boolean not null default true,
  add column extra_bed_minor bigint not null default 0 check (extra_bed_minor >= 0);

alter table public.hotel_stays
  add column extra_beds int not null default 0 check (extra_beds >= 0);

comment on column public.room_types.extra_bed_minor is
  'Charge in minor units per extra bed for the whole stay.';
comment on column public.hotel_stays.extra_beds is
  'Requested extra beds while confirmed; charged extra beds after check-in.';

lock table public.room_types, public.hotel_rooms, public.hotel_stays, public.housekeeping_tasks
  in share row exclusive mode;

-- Database-administrator helper used by this migration and the manual runbook.
create or replace function public._hotel_create_floor_room_types()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_base public.room_types;
begin
  select * into v_branch from public.branches
  where id = '33333333-3333-4333-8333-333333333304';
  if not found then return; end if;

  select * into v_base from public.room_types
  where branch_id = v_branch.id and name = 'Standard';

  insert into public.room_types (
    organization_id, business_id, branch_id, name, base_rate_minor,
    max_guests, included_guests, extra_adult_minor, extra_child_minor,
    standard_check_in, standard_check_out, amenities, description,
    extra_bed_allowed, extra_bed_minor
  )
  select
    v_branch.organization_id, v_branch.business_id, v_branch.id, t.name,
    coalesce(v_base.base_rate_minor, 350000),
    t.capacity, t.capacity,
    coalesce(v_base.extra_adult_minor, 0), coalesce(v_base.extra_child_minor, 0),
    coalesce(v_base.standard_check_in, time '14:00'),
    coalesce(v_base.standard_check_out, time '12:00'),
    coalesce(v_base.amenities, '[]'::jsonb),
    format('%s guests included; one extra bed available', t.capacity),
    coalesce(v_base.extra_bed_allowed, true),
    coalesce(v_base.extra_bed_minor, 0)
  from (values
    ('Queen', 2),
    ('Deluxe', 2),
    ('Queen Deluxe', 2),
    ('Suite Deluxe', 4)
  ) as t(name, capacity)
  on conflict (branch_id, name) do nothing;
end;
$$;

do $$
declare
  v_branch public.branches;
  v_reason text;
  v_room public.hotel_rooms;
  v_type_id uuid;
  v_old int;
  v_new int;
  v_type_name text;
begin
  select * into v_branch from public.branches
  where id = '33333333-3333-4333-8333-333333333304';
  if not found then
    raise notice 'M30: Hotel Main branch not found; inventory unchanged';
    return;
  end if;

  if exists (
    select 1 from public.hotel_stays s
    where s.branch_id = v_branch.id
       or s.room_id in (select r.id from public.hotel_rooms r where r.branch_id = v_branch.id)
  ) then
    v_reason := 'Hotel Main has stay records';
  elsif exists (
    select 1
    from public.hotel_rooms r
    join public.room_types rt on rt.id = r.room_type_id
    where r.branch_id = v_branch.id
      and (
        r.room_number not in (
          '101','102','103','104','105','106','107',
          '108','109','110','111','112','113','114'
        )
        or rt.name <> 'Standard'
        or rt.branch_id <> v_branch.id
      )
  ) then
    v_reason := 'Hotel Main has custom or conflicting room inventory';
  elsif exists (
    select 1 from public.room_types rt
    where rt.branch_id = v_branch.id
      and rt.name in ('Queen', 'Deluxe', 'Queen Deluxe', 'Suite Deluxe')
      and not rt.is_active
  ) then
    v_reason := 'Hotel Main has an inactive target room type';
  end if;

  if v_reason is not null then
    raise notice 'M30: %; inventory unchanged. Follow docs/data/hotel-room-inventory.md', v_reason;
    perform public.write_audit_log(
      v_branch.organization_id, v_branch.id, 'hotel.inventory.m30_skipped', 'branch', v_branch.id,
      jsonb_build_object('reason', v_reason)
    );
    return;
  end if;

  perform public._hotel_create_floor_room_types();

  -- Existing target types must still have the capacities defined for this inventory.
  update public.room_types rt
  set max_guests = t.capacity, included_guests = t.capacity
  from (values
    ('Queen', 2), ('Deluxe', 2), ('Queen Deluxe', 2), ('Suite Deluxe', 4)
  ) as t(name, capacity)
  where rt.branch_id = v_branch.id and rt.name = t.name;

  -- Renumber in place to retain room IDs, housekeeping tasks, and room status.
  for i in 1..14 loop
    v_old := 100 + i;
    v_new := case when i <= 5 then 300 + i else 400 + (i - 5) end;
    v_type_name := case
      when v_new between 301 and 305 then 'Queen'
      when v_new between 401 and 408 then 'Deluxe'
      else 'Suite Deluxe'
    end;

    select id into v_type_id from public.room_types
    where branch_id = v_branch.id and name = v_type_name;

    select * into v_room from public.hotel_rooms
    where branch_id = v_branch.id and room_number = v_old::text;

    if found then
      update public.hotel_rooms
      set room_number = v_new::text,
          room_type_id = v_type_id,
          display_name = case
            when display_name is null or display_name in (v_old::text, 'Room ' || v_old::text)
              then 'Room ' || v_new::text
            else display_name
          end
      where id = v_room.id;
    else
      insert into public.hotel_rooms (
        organization_id, business_id, branch_id, room_type_id, room_number, display_name
      ) values (
        v_branch.organization_id, v_branch.business_id, v_branch.id,
        v_type_id, v_new::text, 'Room ' || v_new::text
      );
    end if;
  end loop;

  -- Queen Deluxe intentionally starts without dedicated rooms.
  -- Retire the unused Standard type; public availability lists every room type.
  delete from public.room_types rt
  where rt.branch_id = v_branch.id
    and rt.name = 'Standard'
    and not exists (select 1 from public.hotel_rooms r where r.room_type_id = rt.id);

  perform public.write_audit_log(
    v_branch.organization_id, v_branch.id, 'hotel.inventory.m30', 'branch', v_branch.id,
    jsonb_build_object('rooms', 14, 'queen', 5, 'deluxe', 8, 'queen_deluxe', 0, 'suite_deluxe', 1)
  );
end;
$$;

-- Validate extra beds and return the room type used for pricing.
create or replace function public._hotel_extra_bed_type(
  p_room_id uuid,
  p_extra_beds int,
  p_guests int
)
returns public.room_types
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.hotel_rooms;
  v_type public.room_types;
begin
  if p_extra_beds is null or p_extra_beds < 0 or p_extra_beds > 1 then
    raise exception 'extra beds must be between 0 and 1';
  end if;

  select * into v_room from public.hotel_rooms where id = p_room_id for update;
  if not found then raise exception 'room not found'; end if;

  select * into v_type from public.room_types where id = v_room.room_type_id for share;
  if not found then raise exception 'room type not found'; end if;

  if v_type.branch_id <> v_room.branch_id
     or v_type.organization_id <> v_room.organization_id
     or v_type.business_id <> v_room.business_id then
    raise exception 'room type does not belong to room branch';
  end if;

  if p_extra_beds > 0 and not v_type.extra_bed_allowed then
    raise exception 'extra beds are not allowed for this room type';
  end if;

  if p_guests > v_type.max_guests + p_extra_beds then
    raise exception 'guest count exceeds room capacity';
  end if;

  return v_type;
end;
$$;

-- Post the charge for additional beds. Caller holds the stay lock.
create or replace function public._hotel_charge_extra_beds(
  p_stay_id uuid,
  p_quantity int,
  p_type public.room_types
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_folio public.guest_folios;
  v_room public.hotel_rooms;
  v_nights int;
  v_amount bigint;
  v_extra bigint;
begin
  if p_quantity = 0 then return; end if;

  select * into v_stay from public.hotel_stays where id = p_stay_id;
  select * into v_room from public.hotel_rooms where id = v_stay.room_id;
  v_nights := v_stay.check_out - v_stay.check_in;

  select * into v_folio from public.guest_folios where stay_id = p_stay_id for update;
  if not found then
    -- Public and legacy bookings do not create a folio before check-in.
    insert into public.guest_folios (organization_id, business_id, branch_id, stay_id)
    values (v_stay.organization_id, v_stay.business_id, v_stay.branch_id, v_stay.id)
    returning * into v_folio;

    v_extra := greatest(0, v_stay.adults - p_type.included_guests - v_stay.extra_beds) * p_type.extra_adult_minor
      + greatest(0, v_stay.children) * p_type.extra_child_minor;

    insert into public.folio_lines (
      folio_id, organization_id, business_id, branch_id, entry_type,
      amount_minor, description, business_division, created_by
    ) values (
      v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
      'room_charge', p_type.base_rate_minor * v_nights + v_extra * v_nights,
      format('Room %s · %s night(s)', v_room.room_number, v_nights), 'hotel', auth.uid()
    );
  elsif v_folio.status <> 'open' then
    raise exception 'folio closed';
  end if;

  if v_folio.branch_id <> v_stay.branch_id
     or v_folio.organization_id <> v_stay.organization_id
     or v_folio.business_id <> v_stay.business_id then
    raise exception 'folio does not belong to stay branch';
  end if;

  v_amount := p_type.extra_bed_minor * p_quantity;

  insert into public.folio_lines (
    folio_id, organization_id, business_id, branch_id, entry_type,
    amount_minor, description, business_division, created_by
  ) values (
    v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
    'service_charge', v_amount,
    format('Extra bed · %s × ₱%s per stay', p_quantity, to_char(p_type.extra_bed_minor / 100.0, 'FM999,999,999,990.00')),
    'hotel', auth.uid()
  );

  perform public.write_audit_log(
    v_stay.organization_id, v_stay.branch_id, 'hotel.extra_bed.charge', 'hotel_stay', v_stay.id,
    jsonb_build_object(
      'folio_id', v_folio.id,
      'quantity', p_quantity,
      'unit_price_minor', p_type.extra_bed_minor,
      'amount_minor', v_amount,
      'room_type_id', p_type.id
    )
  );
end;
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
      'extra_bed_allowed', rt.extra_bed_allowed,
      'extra_bed_minor', rt.extra_bed_minor,
      'extra_beds', coalesce(s.extra_beds, 0),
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

  return jsonb_build_object(
    'on_date', p_on_date,
    'stats', v_stats,
    'rooms', v_rooms,
    'room_types', (
      select coalesce(jsonb_agg(rt.name order by rt.name), '[]'::jsonb)
      from public.room_types rt
      where rt.branch_id = p_branch_id and rt.is_active
    )
  );
end;
$$;

drop function public.hotel_create_reservation(uuid, uuid, text, date, date, int, int, text, text, uuid, text, text, time, time, boolean);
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
  p_check_in_now boolean default false,
  p_extra_beds int default 0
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
  if p_extra_beds is null or p_extra_beds < 0 or p_extra_beds > 1 then
    raise exception 'extra beds must be between 0 and 1';
  end if;

  select r.* into v_room
  from public.hotel_rooms r
  where r.id = p_room_id and r.branch_id = p_branch_id
  for update;

  if not found then raise exception 'room not found'; end if;
  v_type := public._hotel_extra_bed_type(v_room.id, p_extra_beds, p_adults + p_children);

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
    booking_source, special_requests, booking_ref, expected_arrival, expected_departure, extra_beds
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_room_id, p_customer_id,
    trim(p_guest_name), p_check_in, p_check_out,
    case when p_check_in_now then 'checked_in' else 'confirmed' end,
    p_adults, p_children, p_guest_phone, p_guest_email,
    p_booking_source, p_special_requests, v_ref, p_expected_arrival, p_expected_departure, p_extra_beds
  )
  returning id into v_stay_id;

  insert into public.guest_folios (organization_id, business_id, branch_id, stay_id)
  values (v_branch.organization_id, v_branch.business_id, p_branch_id, v_stay_id)
  returning id into v_folio_id;

  v_extra := greatest(0, p_adults - v_type.included_guests - p_extra_beds) * v_type.extra_adult_minor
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
    perform public._hotel_charge_extra_beds(v_stay_id, p_extra_beds, v_type);
  end if;

  perform public.write_audit_log(
    v_branch.organization_id, p_branch_id, 'hotel.reservation.create', 'hotel_stay', v_stay_id,
    jsonb_build_object('booking_ref', v_ref, 'check_in_now', p_check_in_now, 'extra_beds', p_extra_beds)
  );

  return v_stay_id;
end;
$$;

drop function public.hotel_check_in_stay(uuid);

create or replace function public.hotel_check_in_stay(
  p_stay_id uuid,
  p_extra_beds int default null,
  p_adults int default null,
  p_children int default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_type public.room_types;
  v_beds int;
  v_adults int;
  v_children int;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  perform public.assert_branch_capability(v_stay.branch_id, 'module.calendar.manage');
  if v_stay.status <> 'confirmed' then raise exception 'stay cannot check in'; end if;

  v_beds := coalesce(p_extra_beds, v_stay.extra_beds);
  v_adults := coalesce(p_adults, v_stay.adults);
  v_children := coalesce(p_children, v_stay.children);

  if v_adults < 1 or v_children < 0 then
    raise exception 'invalid guest count';
  end if;

  -- Preserve check-in of legacy reservations that were booked under earlier capacities.
  if v_beds <> 0 or v_stay.extra_beds <> 0
     or v_adults <> v_stay.adults or v_children <> v_stay.children then
    v_type := public._hotel_extra_bed_type(v_stay.room_id, v_beds, v_adults + v_children);
  end if;

  update public.hotel_stays
  set status = 'checked_in',
      checked_in_at = timezone('utc', now()),
      extra_beds = v_beds,
      adults = v_adults,
      children = v_children
  where id = p_stay_id;

  update public.hotel_rooms set status = 'occupied' where id = v_stay.room_id;

  perform public._hotel_charge_extra_beds(p_stay_id, v_beds, v_type);

  perform public.write_audit_log(
    v_stay.organization_id, v_stay.branch_id, 'hotel.stay.check_in', 'hotel_stay', p_stay_id,
    jsonb_build_object('extra_beds', v_beds, 'adults', v_adults, 'children', v_children)
  );
end;
$$;

-- Add extra beds to a checked-in stay. The expected count makes stale retries fail safely.
create or replace function public.hotel_add_extra_beds(
  p_stay_id uuid,
  p_extra_beds int,
  p_expected_extra_beds int,
  p_adults int default null,
  p_children int default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_type public.room_types;
  v_adults int;
  v_children int;
  v_total int;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  perform public.assert_branch_capability(v_stay.branch_id, 'module.calendar.manage');
  if v_stay.status <> 'checked_in' then raise exception 'stay is not checked in'; end if;

  if p_expected_extra_beds is distinct from v_stay.extra_beds then
    raise exception 'extra beds changed; refresh and try again';
  end if;
  if p_extra_beds is null or p_extra_beds < 1 then
    raise exception 'select at least one extra bed to add';
  end if;

  v_total := v_stay.extra_beds + p_extra_beds;
  v_adults := coalesce(p_adults, v_stay.adults);
  v_children := coalesce(p_children, v_stay.children);
  if v_adults < 1 or v_children < 0 then
    raise exception 'invalid guest count';
  end if;

  v_type := public._hotel_extra_bed_type(v_stay.room_id, v_total, v_adults + v_children);

  update public.hotel_stays
  set extra_beds = v_total, adults = v_adults, children = v_children
  where id = p_stay_id;

  perform public._hotel_charge_extra_beds(p_stay_id, p_extra_beds, v_type);

  perform public.write_audit_log(
    v_stay.organization_id, v_stay.branch_id, 'hotel.extra_bed.add', 'hotel_stay', p_stay_id,
    jsonb_build_object(
      'previous_extra_beds', v_stay.extra_beds,
      'extra_beds', v_total,
      'previous_adults', v_stay.adults,
      'previous_children', v_stay.children,
      'adults', v_adults,
      'children', v_children
    )
  );
end;
$$;

-- Extend existing settings RPCs with extra-bed configuration and scope checks.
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
      extra_bed_allowed = coalesce((p_payload->>'extra_bed_allowed')::boolean, extra_bed_allowed),
      extra_bed_minor = coalesce((p_payload->>'extra_bed_minor')::bigint, extra_bed_minor),
      amenities = coalesce(p_payload->'amenities', amenities),
      is_active = coalesce((p_payload->>'is_active')::boolean, is_active)
  where id = p_room_type_id;

  perform public.write_audit_log(
    v_rt.organization_id, v_rt.branch_id, 'hotel.room_type.update', 'room_type', p_room_type_id,
    jsonb_build_object(
      'changes', p_payload,
      'previous_base_rate_minor', v_rt.base_rate_minor,
      'previous_extra_bed_allowed', v_rt.extra_bed_allowed,
      'previous_extra_bed_minor', v_rt.extra_bed_minor
    )
  );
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
  v_type public.room_types;
begin
  select * into v_room from public.hotel_rooms where id = p_room_id for update;
  if not found then raise exception 'room not found'; end if;
  perform public.assert_branch_capability(v_room.branch_id, 'module.catalog.manage');

  if p_room_type_id is not null and p_room_type_id <> v_room.room_type_id then
    select * into v_type from public.room_types where id = p_room_type_id for share;
    if not found
       or v_type.branch_id <> v_room.branch_id
       or v_type.organization_id <> v_room.organization_id
       or v_type.business_id <> v_room.business_id then
      raise exception 'room type does not belong to room branch';
    end if;
    if not v_type.is_active then raise exception 'room type is inactive'; end if;

    if exists (
      select 1 from public.hotel_stays s
      where s.room_id = p_room_id
        and s.status in ('confirmed', 'checked_in')
        and (
          s.adults + s.children > v_type.max_guests + case when v_type.extra_bed_allowed then s.extra_beds else 0 end
          or (s.extra_beds > 0 and not v_type.extra_bed_allowed)
        )
    ) then
      raise exception 'existing stay exceeds capacity or extra bed policy of selected room type';
    end if;
  end if;

  update public.hotel_rooms
  set room_number = coalesce(nullif(trim(p_room_number), ''), room_number),
      display_name = coalesce(nullif(trim(p_display_name), ''), display_name),
      room_type_id = coalesce(p_room_type_id, room_type_id),
      is_active = coalesce(p_is_active, is_active)
  where id = p_room_id;

  perform public.write_audit_log(
    v_room.organization_id, v_room.branch_id, 'hotel.room.update', 'hotel_room', p_room_id,
    jsonb_build_object(
      'previous_room_number', v_room.room_number,
      'previous_room_type_id', v_room.room_type_id,
      'room_number', coalesce(nullif(trim(p_room_number), ''), v_room.room_number),
      'room_type_id', coalesce(p_room_type_id, v_room.room_type_id),
      'is_active', coalesce(p_is_active, v_room.is_active)
    )
  );
end;
$$;

-- Enforce branch scope for direct writes as well as RPC writes.
create or replace function public._hotel_check_room_type_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.room_types rt
    where rt.id = new.room_type_id
      and rt.branch_id = new.branch_id
      and rt.organization_id = new.organization_id
      and rt.business_id = new.business_id
  ) then
    raise exception 'room type does not belong to room branch';
  end if;
  return new;
end;
$$;

create trigger hotel_rooms_check_room_type_scope
  before insert or update of room_type_id, branch_id, organization_id, business_id
  on public.hotel_rooms
  for each row execute function public._hotel_check_room_type_scope();

do $$
declare
  f text;
begin
  foreach f in array array[
    'public._hotel_create_floor_room_types()',
    'public._hotel_extra_bed_type(uuid,int,int)',
    'public._hotel_charge_extra_beds(uuid,int,public.room_types)',
    'public._hotel_check_room_type_scope()'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;

  foreach f in array array[
    'public.hotel_create_reservation(uuid,uuid,text,date,date,int,int,text,text,uuid,text,text,time,time,boolean,int)',
    'public.hotel_check_in_stay(uuid,int,int,int)',
    'public.hotel_add_extra_beds(uuid,int,int,int,int)',
    'public.hotel_update_room_type_settings(uuid,jsonb)',
    'public.hotel_update_room_settings(uuid,text,text,uuid,boolean)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end;
$$;

notify pgrst, 'reload schema';
