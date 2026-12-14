-- M18: Domain booking RPCs

create or replace function public.schedule_appointment(
  p_branch_id uuid,
  p_catalog_item_id uuid,
  p_staff_user_id uuid,
  p_customer_id uuid,
  p_start_at timestamptz,
  p_duration_minutes int,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_end timestamptz;
  v_id uuid;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.calendar.manage');
  if p_duration_minutes is null or p_duration_minutes <= 0 then
    raise exception 'invalid duration';
  end if;
  v_end := p_start_at + make_interval(mins => p_duration_minutes);

  if not exists (
    select 1 from public.catalog_items c
    where c.id = p_catalog_item_id and c.branch_id = p_branch_id and c.item_type = 'service'
  ) then
    raise exception 'service not found in branch';
  end if;

  insert into public.appointments (
    organization_id, business_id, branch_id, catalog_item_id, staff_user_id,
    customer_id, start_at, end_at, notes, created_by
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_catalog_item_id,
    p_staff_user_id, p_customer_id, p_start_at, v_end, p_notes, auth.uid()
  )
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.complete_appointment(
  p_appointment_id uuid,
  p_commission_minor bigint default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_completion_id uuid;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found then raise exception 'appointment not found'; end if;

  perform public.assert_branch_capability(v_appt.branch_id, 'module.calendar.manage');
  if v_appt.status <> 'scheduled' then raise exception 'appointment not schedulable'; end if;

  update public.appointments set status = 'completed' where id = p_appointment_id;

  insert into public.service_completions (
    appointment_id, organization_id, business_id, branch_id, completed_by
  )
  values (
    p_appointment_id, v_appt.organization_id, v_appt.business_id, v_appt.branch_id, auth.uid()
  )
  returning id into v_completion_id;

  if p_commission_minor > 0 then
    insert into public.commission_lines (
      organization_id, business_id, branch_id, staff_user_id,
      service_completion_id, amount_minor
    )
    values (
      v_appt.organization_id, v_appt.business_id, v_appt.branch_id, v_appt.staff_user_id,
      v_completion_id, p_commission_minor
    );
  end if;

  return v_completion_id;
end;
$$;

create or replace function public.create_event_inquiry(
  p_branch_id uuid,
  p_contact_name text,
  p_event_date date,
  p_guest_count int,
  p_requirements text default null,
  p_contact_email text default null,
  p_contact_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_id uuid;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.calendar.manage');
  insert into public.event_inquiries (
    organization_id, business_id, branch_id, contact_name, contact_email, contact_phone,
    event_date, guest_count, requirements, status
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_contact_name,
    p_contact_email, p_contact_phone, p_event_date, p_guest_count, p_requirements, 'inquiry'
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.confirm_event_reservation(
  p_inquiry_id uuid,
  p_quote_amount_minor bigint,
  p_deposit_minor bigint default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inq public.event_inquiries;
  v_quote_id uuid;
  v_res_id uuid;
begin
  select * into v_inq from public.event_inquiries where id = p_inquiry_id for update;
  if not found then raise exception 'inquiry not found'; end if;
  perform public.assert_branch_capability(v_inq.branch_id, 'module.calendar.manage');
  if v_inq.status not in ('inquiry', 'quoted') then
    raise exception 'inquiry cannot be confirmed from status %', v_inq.status;
  end if;

  insert into public.event_quotes (
    inquiry_id, organization_id, business_id, branch_id, amount_minor, created_by
  )
  values (
    p_inquiry_id, v_inq.organization_id, v_inq.business_id, v_inq.branch_id,
    p_quote_amount_minor, auth.uid()
  )
  returning id into v_quote_id;

  insert into public.event_reservations (
    inquiry_id, quote_id, organization_id, business_id, branch_id, deposit_minor, status, confirmed_at
  )
  values (
    p_inquiry_id, v_quote_id, v_inq.organization_id, v_inq.business_id, v_inq.branch_id,
    coalesce(p_deposit_minor, 0),
    case when coalesce(p_deposit_minor, 0) > 0 then 'pending_deposit' else 'confirmed' end,
    case when coalesce(p_deposit_minor, 0) = 0 then timezone('utc', now()) else null end
  )
  returning id into v_res_id;

  update public.event_inquiries
  set status = case when coalesce(p_deposit_minor, 0) > 0 then 'quoted' else 'reserved' end
  where id = p_inquiry_id;

  return v_res_id;
end;
$$;

create or replace function public.book_hotel_stay(
  p_branch_id uuid,
  p_room_id uuid,
  p_guest_name text,
  p_check_in date,
  p_check_out date,
  p_confirm boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_id uuid;
  v_status text;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.calendar.manage');
  if p_check_out <= p_check_in then raise exception 'invalid stay dates'; end if;
  if not exists (
    select 1 from public.hotel_rooms r where r.id = p_room_id and r.branch_id = p_branch_id
  ) then
    raise exception 'room not in branch';
  end if;

  v_status := case when p_confirm then 'confirmed' else 'inquiry' end;

  insert into public.hotel_stays (
    organization_id, business_id, branch_id, room_id, guest_name,
    check_in, check_out, status
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_room_id, p_guest_name,
    p_check_in, p_check_out, v_status
  )
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.schedule_appointment(uuid, uuid, uuid, uuid, timestamptz, int, text) to authenticated;
grant execute on function public.complete_appointment(uuid, bigint) to authenticated;
grant execute on function public.create_event_inquiry(uuid, text, date, int, text, text, text) to authenticated;
grant execute on function public.confirm_event_reservation(uuid, bigint, bigint) to authenticated;
grant execute on function public.book_hotel_stay(uuid, uuid, text, date, date, boolean) to authenticated;