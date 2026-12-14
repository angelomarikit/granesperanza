-- M22: Booked status + staff status updates for salon appointments

alter table public.appointments drop constraint if exists appointments_status_check;

alter table public.appointments
  add constraint appointments_status_check
  check (status in ('scheduled', 'booked', 'completed', 'cancelled', 'no_show'));

alter table public.appointments drop constraint if exists appointments_staff_no_overlap;

alter table public.appointments
  add constraint appointments_staff_no_overlap
  exclude using gist (
    staff_user_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status in ('scheduled', 'booked', 'completed'));

create or replace function public.set_appointment_status(
  p_appointment_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
begin
  if p_status is null or p_status not in ('scheduled', 'booked', 'no_show', 'cancelled') then
    raise exception 'invalid status';
  end if;

  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then
    raise exception 'appointment not found';
  end if;

  perform public.assert_branch_capability(v_appt.branch_id, 'module.calendar.manage');

  if v_appt.status = 'completed' then
    raise exception 'completed appointments cannot change status';
  end if;

  update public.appointments
  set status = p_status
  where id = p_appointment_id;
end;
$$;

grant execute on function public.set_appointment_status(uuid, text) to authenticated;

-- Patch public salon booking: online requests show as "booked" on staff calendar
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
    customer_id, start_at, end_at, notes, status
  )
  values (
    v_branch.organization_id, v_branch.business_id, v_branch.id, v_service.id,
    p_staff_user_id, v_customer_id, p_start_at, v_end, 'Public online booking', 'booked'
  )
  returning id into v_appt_id;

  insert into public.public_booking_log (journey, branch_id, contact_email, idempotency_key)
  values ('salon', v_branch.id, lower(trim(p_email)), p_idempotency_key)
  returning id into v_log_id;

  return jsonb_build_object('status', 'confirmed', 'appointment_id', v_appt_id);
end;
$$;