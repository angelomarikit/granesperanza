-- M26: Public salon booking without therapist selection (staff assigned later in-branch)

alter table public.appointments
  alter column staff_user_id drop not null;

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

  if p_staff_user_id is not null then
    if not exists (
      select 1 from public.memberships m
      where m.branch_id = v_branch.id and m.user_id = p_staff_user_id and m.status = 'active'
    ) then
      raise exception 'staff not available';
    end if;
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