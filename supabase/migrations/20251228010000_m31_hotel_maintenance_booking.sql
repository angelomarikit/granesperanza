-- M31: Audited hotel maintenance and out-of-service status.
-- Requires M30. Apply locally or on staging before an authorized production release.

create or replace function public.hotel_set_room_status(
  p_room_id uuid,
  p_status text,
  p_branch_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.hotel_rooms;
  v_branch public.branches;
  v_blocked boolean;
  v_status text;
  v_housekeeping text;
  v_existing int;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;

  select * into v_room from public.hotel_rooms where id = p_room_id;
  if not found then raise exception 'room not found or access denied'; end if;

  select * into v_branch from public.branches where id = v_room.branch_id;
  if not found
     or v_branch.organization_id <> v_room.organization_id
     or v_branch.business_id <> v_room.business_id then
    raise exception 'room not found or access denied';
  end if;

  if not (
    public.has_org_wide_access(v_room.organization_id)
    or exists (
      select 1
      from public.memberships m
      join public.role_capabilities rc on rc.role_id = m.role_id
      where m.user_id = auth.uid()
        and m.status = 'active'
        and m.branch_id = v_room.branch_id
        and m.organization_id = v_room.organization_id
        and m.business_id = v_room.business_id
        and rc.capability_code = 'module.calendar.manage'
    )
  ) then
    raise exception 'room not found or access denied';
  end if;

  if p_branch_id is not null and p_branch_id <> v_room.branch_id then
    raise exception 'room does not belong to the active branch';
  end if;

  if p_status is null or p_status not in ('available', 'maintenance', 'out_of_service') then
    raise exception 'invalid room status';
  end if;

  select * into v_room from public.hotel_rooms where id = p_room_id for update;
  if not found then raise exception 'room not found or access denied'; end if;
  if v_room.branch_id <> v_branch.id
     or v_room.organization_id <> v_branch.organization_id
     or v_room.business_id <> v_branch.business_id then
    raise exception 'room changed; refresh and try again';
  end if;

  v_blocked := v_room.status in ('maintenance', 'out_of_service')
    or v_room.housekeeping_status = 'maintenance';
  v_housekeeping := v_room.housekeeping_status;

  if p_status in ('maintenance', 'out_of_service') then
    if v_room.status = p_status then return; end if;

    if exists (
      select 1 from public.hotel_stays s
      where s.room_id = p_room_id and s.status = 'checked_in'
    ) or v_room.status = 'occupied' then
      raise exception 'room has a checked-in guest; check out the guest before changing room status';
    end if;

    v_status := p_status;
    if v_room.status = 'cleaning' and v_housekeeping = 'ready' then
      v_housekeeping := 'cleaning_required';
    end if;
  else
    if not v_blocked then
      if v_room.status = 'available' then return; end if;
      raise exception 'only rooms in maintenance or out of service can be returned to service';
    end if;

    if v_housekeeping = 'maintenance' then
      if exists (
        select 1 from public.housekeeping_tasks t
        where t.room_id = p_room_id and t.status <> 'done'
      ) then
        v_housekeeping := 'cleaning_required';
      else
        v_housekeeping := 'ready';
      end if;
    end if;

    if exists (
      select 1 from public.hotel_stays s
      where s.room_id = p_room_id and s.status = 'checked_in'
    ) then
      v_status := 'occupied';
    elsif v_housekeeping in ('cleaning_required', 'in_progress') then
      v_status := 'cleaning';
    else
      v_status := 'available';
    end if;
  end if;

  update public.hotel_rooms
  set status = v_status, housekeeping_status = v_housekeeping
  where id = p_room_id;

  select count(*)::int into v_existing
  from public.hotel_stays s
  where s.room_id = p_room_id
    and s.status in ('confirmed', 'checked_in')
    and s.check_out > (timezone('Asia/Manila', now()))::date;

  perform public.write_audit_log(
    v_room.organization_id, v_room.branch_id, 'hotel.room.status', 'hotel_room', p_room_id,
    jsonb_build_object(
      'room_number', v_room.room_number,
      'previous_status', v_room.status,
      'previous_housekeeping_status', v_room.housekeeping_status,
      'requested_status', p_status,
      'status', v_status,
      'housekeeping_status', v_housekeeping,
      'existing_stays', v_existing
    )
  );
end;
$$;

-- Every booking and check-in path locks the same room row as the status RPC.
create or replace function public._hotel_guard_stay_room_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.hotel_rooms;
begin
  if new.status not in ('confirmed', 'checked_in') then return new; end if;

  if tg_op = 'UPDATE' then
    if new.status = old.status
       and new.room_id = old.room_id
       and new.check_in = old.check_in
       and new.check_out = old.check_out then
      return new;
    end if;
  end if;

  select * into v_room from public.hotel_rooms where id = new.room_id for update;
  if found and (
    v_room.status in ('maintenance', 'out_of_service')
    or v_room.housekeeping_status = 'maintenance'
  ) then
    raise exception 'room is under maintenance or out of service; return it to service before booking or checking in';
  end if;
  return new;
end;
$$;

create trigger hotel_stays_guard_room_status
  before insert or update of status, room_id, check_in, check_out
  on public.hotel_stays
  for each row execute function public._hotel_guard_stay_room_status();

-- Direct API writes must not bypass the audited status transition.
create or replace function public._hotel_guard_direct_room_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if new.status <> 'available' or new.housekeeping_status <> 'ready' then
        raise exception 'use the room status action to change room status';
      end if;
    elsif new.status is distinct from old.status
       or new.housekeeping_status is distinct from old.housekeeping_status then
      raise exception 'use the room status action to change room status';
    end if;
  end if;
  return new;
end;
$$;

create trigger hotel_rooms_guard_direct_status
  before insert or update on public.hotel_rooms
  for each row execute function public._hotel_guard_direct_room_status();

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
      and r.branch_id = b.id
      and r.is_active
      and r.housekeeping_status <> 'maintenance'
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
    and r.is_active
    and r.housekeeping_status <> 'maintenance'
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

  if v_room.status in ('maintenance', 'out_of_service') or v_room.housekeeping_status = 'maintenance' then
    raise exception 'room is under maintenance or out of service; use Return to service';
  end if;

  update public.hotel_rooms
  set status = 'available', housekeeping_status = 'ready'
  where id = p_room_id;

  update public.housekeeping_tasks
  set status = 'done', completed_at = timezone('utc', now()), assigned_to = auth.uid()
  where room_id = p_room_id and status <> 'done';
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

  -- Preserve a maintenance block on legacy stays that were already checked in.
  update public.hotel_rooms
  set status = case
        when status in ('maintenance', 'out_of_service') then status
        else 'cleaning'
      end,
      housekeeping_status = case
        when housekeeping_status = 'maintenance' then 'maintenance'
        else 'cleaning_required'
      end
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

revoke all on function public.hotel_set_room_status(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.hotel_set_room_status(uuid, text, uuid) to authenticated, service_role;
revoke all on function public._hotel_guard_stay_room_status() from public, anon, authenticated;
revoke all on function public._hotel_guard_direct_room_status() from public, anon, authenticated;

-- Hotel staff who manage bookings can read the room list for their own branch.
create policy hotel_rooms_select_calendar on public.hotel_rooms
  for select to authenticated
  using (
    exists (
      select 1
      from public.memberships m
      join public.role_capabilities rc on rc.role_id = m.role_id
      where m.user_id = auth.uid()
        and m.status = 'active'
        and m.branch_id = hotel_rooms.branch_id
        and m.organization_id = hotel_rooms.organization_id
        and m.business_id = hotel_rooms.business_id
        and rc.capability_code = 'module.calendar.manage'
    )
  );

notify pgrst, 'reload schema';
