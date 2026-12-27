-- M32: Public booking notes, auditable cancellation, and shared booking payments.
-- Runs after m29 (POS pricing), m30 (hotel inventory), and the planned m31 (maintenance).

alter table public.appointments
  add column customer_note text check (customer_note is null or char_length(customer_note) <= 1000),
  add column quoted_price_minor bigint check (quoted_price_minor is null or quoted_price_minor >= 0);
alter table public.event_inquiries
  add column customer_note text check (customer_note is null or char_length(customer_note) <= 1000);
alter table public.hotel_stays
  add column customer_note text check (customer_note is null or char_length(customer_note) <= 1000),
  add column quoted_room_minor bigint check (quoted_room_minor is null or quoted_room_minor >= 0);

alter table public.sales
  add column settlement_type text not null default 'direct'
    check (settlement_type in ('direct', 'folio', 'booking')),
  add column checkout_request jsonb;

update public.sales s set settlement_type = 'folio'
where exists (select 1 from public.folio_lines fl where fl.source_sale_id = s.id);

create index if not exists sales_branch_customer_idx on public.sales (branch_id, customer_id, posted_at desc);

create or replace function public.branch_has_capability(p_branch_id uuid, p_capability text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1 from public.branches b
    where b.id = p_branch_id and (
      public.has_org_wide_access(b.organization_id)
      or exists (
        select 1 from public.memberships m
        join public.role_capabilities rc on rc.role_id = m.role_id
        where m.user_id = auth.uid() and m.branch_id = b.id
          and m.organization_id = b.organization_id
          and m.status = 'active' and rc.capability_code = p_capability
      )
    )
  );
$$;

create or replace function public._branch_is_manager(p_branch_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1 from public.branches b
    where b.id = p_branch_id and (
      public.has_org_wide_access(b.organization_id)
      or exists (
        select 1 from public.memberships m
        join public.roles r on r.id = m.role_id
        where m.user_id = auth.uid() and m.branch_id = b.id
          and m.status = 'active'
          and r.code in ('salon_general_manager', 'branch_manager')
      )
    )
  );
$$;

create or replace function public._can_view_billing(p_branch_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.branch_has_capability(p_branch_id, 'module.calendar.manage')
      or public.branch_has_capability(p_branch_id, 'module.pos.use')
      or public.branch_has_capability(p_branch_id, 'module.customers.manage')
      or public.branch_has_capability(p_branch_id, 'reports.branch');
$$;

create or replace function public._require_branch_capability(p_branch_id uuid, p_capability text)
returns void
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_branch_id is null or not public.branch_has_capability(p_branch_id, p_capability) then
    raise exception 'permission denied';
  end if;
end;
$$;

-- Public wrapper preserves the existing booking functions and their availability rules.
create or replace function public.public_book_with_note(
  p_journey text,
  p_args jsonb,
  p_customer_note text default null
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_note text := nullif(btrim(p_customer_note), '');
  v_result jsonb;
begin
  if p_args is null or jsonb_typeof(p_args) <> 'object' then
    raise exception 'invalid booking';
  end if;
  if char_length(coalesce(v_note, '')) > 1000 then
    raise exception 'note must be 1000 characters or fewer';
  end if;

  if p_journey = 'salon' then
    v_result := public.public_book_salon_appointment(
      p_args ->> 'p_branch_code',
      (p_args ->> 'p_service_id')::uuid,
      (p_args ->> 'p_staff_user_id')::uuid,
      (p_args ->> 'p_start_at')::timestamptz,
      p_args ->> 'p_full_name',
      p_args ->> 'p_email',
      p_args ->> 'p_phone',
      p_args ->> 'p_idempotency_key'
    );
    if v_result ? 'appointment_id' then
      update public.appointments set customer_note = v_note
      where id = (v_result ->> 'appointment_id')::uuid;
    end if;
  elsif p_journey = 'reception' then
    v_result := public.public_submit_reception_inquiry(
      coalesce(p_args ->> 'p_branch_code', 'reception_main'),
      p_args ->> 'p_contact_name',
      p_args ->> 'p_email',
      p_args ->> 'p_phone',
      (p_args ->> 'p_event_date')::date,
      (p_args ->> 'p_guest_count')::int,
      p_args ->> 'p_requirements',
      p_args ->> 'p_idempotency_key'
    );
    if v_result ? 'inquiry_id' then
      update public.event_inquiries set customer_note = v_note
      where id = (v_result ->> 'inquiry_id')::uuid;
    end if;
  elsif p_journey = 'hotel' then
    v_result := public.public_book_hotel_stay(
      p_args ->> 'p_branch_code',
      (p_args ->> 'p_room_type_id')::uuid,
      (p_args ->> 'p_check_in')::date,
      (p_args ->> 'p_check_out')::date,
      p_args ->> 'p_guest_name',
      p_args ->> 'p_email',
      p_args ->> 'p_phone',
      p_args ->> 'p_idempotency_key'
    );
    if v_result ? 'stay_id' then
      update public.hotel_stays set customer_note = v_note
      where id = (v_result ->> 'stay_id')::uuid;
    end if;
  else
    raise exception 'invalid booking journey';
  end if;
  return v_result;
end;
$$;

create or replace function public._hotel_current_room_amount(p_stay public.hotel_stays)
returns bigint
language sql stable security definer set search_path = public
as $$
  select (
    rt.base_rate_minor
    + greatest(0, p_stay.adults - rt.included_guests - p_stay.extra_beds) * rt.extra_adult_minor
    + greatest(0, p_stay.children) * rt.extra_child_minor
  ) * (p_stay.check_out - p_stay.check_in)
  from public.hotel_rooms r
  join public.room_types rt on rt.id = r.room_type_id
  where r.id = p_stay.room_id;
$$;

create or replace function public._snapshot_booking_price()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.branches b
    where b.id = new.branch_id and b.organization_id = new.organization_id
      and b.business_id = new.business_id
  ) then
    raise exception 'booking scope mismatch';
  end if;
  if new.customer_id is not null and not exists (
    select 1 from public.customers c
    where c.id = new.customer_id and c.branch_id = new.branch_id
      and c.organization_id = new.organization_id and c.business_id = new.business_id
  ) then
    raise exception 'customer not found in branch';
  end if;

  if tg_table_name = 'appointments' then
    select c.unit_price_minor into new.quoted_price_minor
    from public.catalog_items c where c.id = new.catalog_item_id;
  elsif tg_table_name = 'hotel_stays' then
    new.quoted_room_minor := public._hotel_current_room_amount(new);
  end if;
  return new;
end;
$$;

create trigger appointments_snapshot_price before insert on public.appointments
for each row execute function public._snapshot_booking_price();
create trigger hotel_stays_snapshot_price before insert on public.hotel_stays
for each row execute function public._snapshot_booking_price();

create table public.billing_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  appointment_id uuid unique references public.appointments(id) on delete restrict,
  event_inquiry_id uuid unique references public.event_inquiries(id) on delete restrict,
  hotel_stay_id uuid unique references public.hotel_stays(id) on delete restrict,
  sale_id uuid unique references public.sales(id) on delete restrict,
  quoted_minor bigint check (quoted_minor is null or quoted_minor >= 0),
  created_at timestamptz not null default now(),
  check (num_nonnulls(appointment_id, event_inquiry_id, hotel_stay_id) <= 1),
  check (num_nonnulls(appointment_id, event_inquiry_id, hotel_stay_id, sale_id) >= 1),
  check (hotel_stay_id is null or sale_id is null),
  foreign key (branch_id, organization_id) references public.branches(id, organization_id),
  foreign key (branch_id, business_id) references public.branches(id, business_id)
);

create table public.billing_entries (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.billing_accounts(id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  entry_type text not null check (entry_type in ('receipt', 'refund')),
  kind text not null check (kind in ('down_payment', 'partial', 'full', 'refund')),
  amount_minor bigint not null check (amount_minor > 0),
  method text not null check (method in ('cash', 'card', 'transfer', 'other')),
  reference text check (reference is null or char_length(reference) <= 300),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default clock_timestamp(),
  idempotency_key text not null unique,
  request_data jsonb not null,
  check ((entry_type = 'refund') = (kind = 'refund')),
  foreign key (branch_id, organization_id) references public.branches(id, organization_id),
  foreign key (branch_id, business_id) references public.branches(id, business_id)
);
create index billing_entries_account_idx on public.billing_entries(account_id, created_at);

alter table public.folio_lines
  add column billing_entry_id uuid unique references public.billing_entries(id) on delete restrict,
  add column is_payment_refund boolean not null default false;

create table public.booking_cancellations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  booking_type text not null check (booking_type in ('appointment', 'event', 'hotel')),
  booking_id uuid not null,
  previous_status text not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  cancelled_by uuid references auth.users(id) on delete set null,
  cancelled_at timestamptz not null default now(),
  unique (booking_type, booking_id),
  foreign key (branch_id, organization_id) references public.branches(id, organization_id),
  foreign key (branch_id, business_id) references public.branches(id, business_id)
);

-- Link historical salon completions only where an explicit sale link already exists.
insert into public.billing_accounts (organization_id, business_id, branch_id, appointment_id, sale_id)
select a.organization_id, a.business_id, a.branch_id, a.id, s.id
from public.service_completions sc
join public.appointments a on a.id = sc.appointment_id
join public.sales s on s.id = sc.sale_id and s.branch_id = a.branch_id
where s.settlement_type <> 'folio';

update public.sales s set settlement_type = 'booking'
where exists (select 1 from public.billing_accounts b where b.sale_id = s.id);

create or replace function public._ensure_hotel_folio(p_stay_id uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_folio public.guest_folios;
  v_amount bigint;
  v_room text;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'booking not found'; end if;
  select * into v_folio from public.guest_folios where stay_id = p_stay_id for update;
  if found then return v_folio.id; end if;

  v_amount := coalesce(
    (select quoted_minor from public.billing_accounts where hotel_stay_id = p_stay_id),
    v_stay.quoted_room_minor,
    public._hotel_current_room_amount(v_stay)
  );
  select room_number into v_room from public.hotel_rooms where id = v_stay.room_id;

  insert into public.guest_folios (organization_id, business_id, branch_id, stay_id)
  values (v_stay.organization_id, v_stay.business_id, v_stay.branch_id, v_stay.id)
  returning * into v_folio;

  insert into public.folio_lines (
    folio_id, organization_id, business_id, branch_id, entry_type,
    amount_minor, description, business_division, created_by
  ) values (
    v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
    'room_charge', v_amount,
    format('Room %s · %s night(s)', v_room, v_stay.check_out - v_stay.check_in),
    'hotel', auth.uid()
  );
  return v_folio.id;
end;
$$;

create or replace function public._hotel_checkin_folio()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'checked_in' and old.status is distinct from 'checked_in' then
    perform public._ensure_hotel_folio(new.id);
  end if;
  return new;
end;
$$;

create trigger hotel_stays_checkin_folio after update of status on public.hotel_stays
for each row execute function public._hotel_checkin_folio();

-- Internal normalized target. Never expose directly to API roles.
create or replace function public._billing_target(p_type text, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  r jsonb;
begin
  if p_type = 'appointment' then
    select jsonb_build_object(
      'type', p_type, 'id', a.id,
      'organization_id', a.organization_id, 'business_id', a.business_id, 'branch_id', a.branch_id,
      'customer_id', a.customer_id,
      'customer_name', coalesce(c.full_name, 'No linked customer'),
      'email', c.email, 'phone', c.phone,
      'title', coalesce(ci.name, 'Appointment'),
      'catalog_item_id', a.catalog_item_id,
      'date', to_char(a.start_at at time zone 'Asia/Manila', 'YYYY-MM-DD'),
      'end_date', to_char(a.start_at at time zone 'Asia/Manila', 'YYYY-MM-DD'),
      'start_at', a.start_at, 'end_at', a.end_at,
      'status', a.status,
      'customer_note', a.customer_note,
      'other_note', nullif(a.notes, 'Public online booking'),
      'base_total_minor', coalesce(b.quoted_minor, a.quoted_price_minor, ci.unit_price_minor),
      'price_estimated', (b.quoted_minor is null and a.quoted_price_minor is null and b.sale_id is null),
      'account_id', b.id, 'sale_id', b.sale_id
    ) into r
    from public.appointments a
    left join public.customers c on c.id = a.customer_id and c.branch_id = a.branch_id
    left join public.catalog_items ci on ci.id = a.catalog_item_id
    left join public.billing_accounts b on b.appointment_id = a.id
    where a.id = p_id;

  elsif p_type = 'event' then
    select jsonb_build_object(
      'type', p_type, 'id', e.id,
      'organization_id', e.organization_id, 'business_id', e.business_id, 'branch_id', e.branch_id,
      'customer_id', e.customer_id,
      'customer_name', coalesce(c.full_name, e.contact_name),
      'email', coalesce(c.email, e.contact_email), 'phone', coalesce(c.phone, e.contact_phone),
      'title', format('Event · %s guests', e.guest_count),
      'date', e.event_date, 'end_date', e.event_date,
      'status', e.status,
      'reservation_status', er.status,
      'required_deposit_minor', coalesce(er.deposit_minor, 0),
      'customer_note', e.customer_note,
      'other_note', nullif(e.requirements, ''),
      'base_total_minor', q.amount_minor,
      'price_estimated', false,
      'account_id', b.id, 'sale_id', b.sale_id
    ) into r
    from public.event_inquiries e
    left join public.customers c on c.id = e.customer_id and c.branch_id = e.branch_id
    left join public.event_reservations er on er.inquiry_id = e.id
    left join public.event_quotes q on q.id = er.quote_id
    left join public.billing_accounts b on b.event_inquiry_id = e.id
    where e.id = p_id;

  elsif p_type = 'hotel' then
    select jsonb_build_object(
      'type', p_type, 'id', h.id,
      'organization_id', h.organization_id, 'business_id', h.business_id, 'branch_id', h.branch_id,
      'customer_id', h.customer_id,
      'customer_name', coalesce(c.full_name, h.guest_name),
      'email', coalesce(c.email, h.guest_email), 'phone', coalesce(c.phone, h.guest_phone),
      'title', format('Room %s', hr.room_number),
      'date', h.check_in, 'end_date', h.check_out - 1,
      'check_out', h.check_out,
      'status', h.status,
      'booking_ref', h.booking_ref,
      'extra_beds', h.extra_beds,
      'customer_note', h.customer_note,
      'other_note', nullif(h.special_requests, ''),
      'folio_id', f.id,
      'base_total_minor', coalesce(b.quoted_minor, h.quoted_room_minor, public._hotel_current_room_amount(h)),
      'price_estimated', (f.id is null and b.quoted_minor is null and h.quoted_room_minor is null),
      'account_id', b.id, 'sale_id', null
    ) into r
    from public.hotel_stays h
    join public.hotel_rooms hr on hr.id = h.room_id
    left join public.customers c on c.id = h.customer_id and c.branch_id = h.branch_id
    left join public.guest_folios f on f.stay_id = h.id
    left join public.billing_accounts b on b.hotel_stay_id = h.id
    where h.id = p_id;

  elsif p_type = 'sale' then
    select jsonb_build_object(
      'type', p_type, 'id', s.id,
      'organization_id', s.organization_id, 'business_id', s.business_id, 'branch_id', s.branch_id,
      'customer_id', s.customer_id,
      'customer_name', coalesce(c.full_name, 'Walk-in'),
      'email', c.email, 'phone', c.phone,
      'title', coalesce((select string_agg(sl.name_snapshot, ', ' order by sl.created_at, sl.id)
                         from public.sale_lines sl where sl.sale_id = s.id), 'POS sale'),
      'date', to_char(s.posted_at at time zone 'Asia/Manila', 'YYYY-MM-DD'),
      'start_at', s.posted_at,
      'status', s.status,
      'settlement_type', s.settlement_type,
      'base_total_minor', s.total_minor,
      'price_estimated', false,
      'account_id', b.id, 'sale_id', s.id,
      'linked_type', case
        when b.appointment_id is not null then 'appointment'
        when b.event_inquiry_id is not null then 'event'
        when s.settlement_type = 'folio' then 'hotel' end,
      'linked_id', coalesce(b.appointment_id, b.event_inquiry_id,
        (select f.stay_id from public.folio_lines fl join public.guest_folios f on f.id = fl.folio_id
         where fl.source_sale_id = s.id))
    ) into r
    from public.sales s
    left join public.customers c on c.id = s.customer_id and c.branch_id = s.branch_id
    left join public.billing_accounts b on b.sale_id = s.id
    where s.id = p_id;
  else
    raise exception 'invalid booking type';
  end if;
  return r;
end;
$$;

create or replace function public._billing_financials(p_type text, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  t jsonb;
  v_total bigint;
  v_received bigint := 0;
  v_refunded bigint := 0;
  v_item_refunds bigint := 0;
  v_net bigint;
  v_balance bigint;
  v_status text;
  v_last_kind text;
  v_account uuid;
  v_sale uuid;
  v_folio uuid;
  v_cancelled boolean;
  v_sale_status text;
begin
  t := public._billing_target(p_type, p_id);
  if t is null then return null; end if;

  if p_type = 'sale' and t ->> 'linked_type' in ('appointment', 'event') then
    return public._billing_financials(t ->> 'linked_type', (t ->> 'linked_id')::uuid);
  end if;

  v_account := (t ->> 'account_id')::uuid;
  v_sale := (t ->> 'sale_id')::uuid;
  v_folio := (t ->> 'folio_id')::uuid;
  v_total := (t ->> 'base_total_minor')::bigint;
  v_cancelled := (t ->> 'status') = 'cancelled';

  if p_type = 'sale' and t ->> 'settlement_type' = 'folio' then
    -- A room charge is settled through the hotel folio. Do not expose another branch's folio.
    declare
      hf jsonb;
      v_hotel_branch uuid;
    begin
      select branch_id into v_hotel_branch from public.hotel_stays
      where id = (t ->> 'linked_id')::uuid;
      if v_hotel_branch is not null then
        hf := public._billing_financials('hotel', (t ->> 'linked_id')::uuid);
      end if;
      return jsonb_build_object(
        'total_minor', v_total,
        'received_minor', 0,
        'refunded_minor', coalesce((select sum(total_refunded_minor) from public.sale_refunds where sale_id = p_id), 0),
        'net_paid_minor', 0,
        'balance_minor', case when hf ->> 'payment_status' = 'paid' then 0 else v_total end,
        'credit_minor', 0,
        'payment_status', coalesce(hf ->> 'payment_status', 'unpaid'),
        'charged_to_room', true,
        'price_estimated', false
      );
    end;
  end if;

  if p_type = 'hotel' then
    if v_folio is not null then
      select
        coalesce(sum(fl.amount_minor) filter (
          where fl.entry_type in ('room_charge', 'service_charge', 'discount', 'adjustment')
            and not fl.is_payment_refund), 0),
        coalesce(-sum(fl.amount_minor) filter (where fl.entry_type in ('payment', 'deposit')), 0),
        coalesce(sum(fl.amount_minor) filter (where fl.is_payment_refund), 0)
      into v_total, v_received, v_refunded
      from public.folio_lines fl where fl.folio_id = v_folio;
    end if;

    select x.kind into v_last_kind
    from (
      select coalesce(be.kind,
        case when fl.entry_type = 'deposit' then 'down_payment' else 'full' end) as kind,
        fl.created_at, fl.id
      from public.folio_lines fl
      left join public.billing_entries be on be.id = fl.billing_entry_id
      where fl.folio_id = v_folio and fl.entry_type in ('payment', 'deposit')
    ) x
    order by x.created_at desc, x.id desc
    limit 1;
  else
    if v_sale is not null then
      select s.total_minor, s.status into v_total, v_sale_status
      from public.sales s where s.id = v_sale;
      select coalesce(sum(p.amount_minor), 0) into v_received
      from public.payments p where p.sale_id = v_sale;
      select coalesce(sum(sr.total_refunded_minor), 0) into v_item_refunds
      from public.sale_refunds sr where sr.sale_id = v_sale;
      v_refunded := v_item_refunds;
    end if;

    if v_account is not null then
      select
        v_received + coalesce(sum(be.amount_minor) filter (where be.entry_type = 'receipt'), 0),
        v_refunded + coalesce(sum(be.amount_minor) filter (where be.entry_type = 'refund'), 0)
      into v_received, v_refunded
      from public.billing_entries be where be.account_id = v_account;

      select be.kind into v_last_kind from public.billing_entries be
      where be.account_id = v_account and be.entry_type = 'receipt'
      order by be.created_at desc, be.id desc limit 1;
    end if;
  end if;

  v_net := v_received - v_refunded;

  if v_total is null then
    v_status := 'unquoted';
    v_balance := null;
  else
    v_balance := greatest(v_total - v_item_refunds - v_net, 0);
    if v_sale_status = 'voided' then
      v_status := 'voided';
      v_balance := 0;
    elsif v_refunded > 0 and v_net <= 0 and (v_cancelled or v_total - v_item_refunds <= 0) then
      v_status := 'refunded';
    elsif v_cancelled then
      v_status := case
        when v_net <= 0 then 'unpaid'
        when v_last_kind = 'down_payment' then 'down_payment'
        else 'partial' end;
    elsif v_balance = 0 then
      v_status := 'paid';
    elsif v_net <= 0 then
      v_status := 'unpaid';
    elsif v_last_kind = 'down_payment' then
      v_status := 'down_payment';
    else
      v_status := 'partial';
    end if;
    if v_cancelled then v_balance := 0; end if;
  end if;

  return jsonb_build_object(
    'total_minor', v_total,
    'received_minor', v_received,
    'refunded_minor', v_refunded,
    'net_paid_minor', v_net,
    'balance_minor', v_balance,
    'credit_minor', case
      when v_cancelled then greatest(v_net, 0)
      when v_total is not null then greatest(v_net - greatest(v_total - v_item_refunds, 0), 0)
      else 0 end,
    'payment_status', v_status,
    'charged_to_room', false,
    'price_estimated', coalesce((t ->> 'price_estimated')::boolean, false)
  );
end;
$$;

create or replace function public._lock_billing_target(p_type text, p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare t jsonb;
begin
  t := public._billing_target(p_type, p_id);
  if t is null then raise exception 'booking not found'; end if;
  if not public._can_view_billing((t ->> 'branch_id')::uuid) then
    raise exception 'permission denied';
  end if;

  if p_type = 'appointment' then
    perform 1 from public.appointments where id = p_id for update;
  elsif p_type = 'event' then
    perform 1 from public.event_inquiries where id = p_id for update;
  elsif p_type = 'hotel' then
    perform 1 from public.hotel_stays where id = p_id for update;
  elsif p_type = 'sale' then
    perform 1 from public.sales where id = p_id for update;
  end if;
  return public._billing_target(p_type, p_id);
end;
$$;

create or replace function public._ensure_billing_account(p_type text, p_id uuid)
returns public.billing_accounts
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb := public._billing_target(p_type, p_id);
  b public.billing_accounts;
begin
  if t is null then raise exception 'booking not found'; end if;
  if t ->> 'account_id' is not null then
    select * into b from public.billing_accounts where id = (t ->> 'account_id')::uuid for update;
    return b;
  end if;
  insert into public.billing_accounts (
    organization_id, business_id, branch_id,
    appointment_id, event_inquiry_id, hotel_stay_id, sale_id, quoted_minor
  ) values (
    (t ->> 'organization_id')::uuid, (t ->> 'business_id')::uuid, (t ->> 'branch_id')::uuid,
    case when p_type = 'appointment' then p_id end,
    case when p_type = 'event' then p_id end,
    case when p_type = 'hotel' then p_id end,
    case when p_type = 'sale' then p_id end,
    (t ->> 'base_total_minor')::bigint
  ) returning * into b;
  return b;
end;
$$;

create or replace function public.record_billing_payment(
  p_type text,
  p_id uuid,
  p_amount_minor bigint,
  p_method text,
  p_kind text,
  p_reference text default null,
  p_idempotency_key text default null,
  p_expected_total_minor bigint default null
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  f jsonb;
  b public.billing_accounts;
  v_existing public.billing_entries;
  v_request jsonb;
  v_entry uuid;
  v_kind text;
  v_balance bigint;
  v_folio uuid;
  v_branch uuid;
begin
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 200 then
    raise exception 'idempotency key required';
  end if;
  t := public._lock_billing_target(p_type, p_id);
  v_branch := (t ->> 'branch_id')::uuid;
  perform public._require_branch_capability(v_branch, 'module.pos.use');

  perform pg_advisory_xact_lock(hashtext('billing:' || p_idempotency_key));
  v_request := jsonb_build_object(
    'type', p_type, 'id', p_id, 'amount', p_amount_minor, 'method', p_method,
    'kind', p_kind, 'reference', nullif(btrim(p_reference), '')
  );
  select * into v_existing from public.billing_entries where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.request_data <> v_request or v_existing.branch_id <> v_branch then
      raise exception 'idempotency key already used';
    end if;
    return jsonb_build_object('payment_id', v_existing.id, 'duplicate', true);
  end if;

  if p_amount_minor is null or p_amount_minor <= 0 or p_amount_minor > 9007199254740991 then
    raise exception 'payment amount must be greater than zero';
  end if;
  if p_method is null or p_method not in ('cash', 'card', 'transfer', 'other') then
    raise exception 'invalid payment method';
  end if;
  if p_kind is null or p_kind not in ('down_payment', 'partial', 'full') then
    raise exception 'invalid payment type';
  end if;
  if char_length(coalesce(p_reference, '')) > 300 then
    raise exception 'reference must be 300 characters or fewer';
  end if;

  if t ->> 'status' in ('cancelled', 'voided') then
    raise exception 'cannot record payment for a cancelled or voided record';
  end if;
  if p_type = 'hotel' and t ->> 'status' not in ('confirmed', 'checked_in') then
    raise exception 'payments require a confirmed or checked-in hotel stay';
  end if;
  if p_type = 'event' and t ->> 'status' not in ('reserved', 'settled', 'quoted') then
    raise exception 'confirm the event with a quote before recording payment';
  end if;
  if p_type = 'event' and t ->> 'base_total_minor' is null then
    raise exception 'confirm the event with a quote before recording payment';
  end if;
  if p_type = 'sale' and (t ->> 'linked_type') is not null then
    raise exception 'record this payment against the linked booking';
  end if;

  f := public._billing_financials(p_type, p_id);
  if f ->> 'total_minor' is null then raise exception 'booking has no confirmed price'; end if;
  if p_expected_total_minor is not null and p_expected_total_minor <> (f ->> 'total_minor')::bigint then
    raise exception 'the total has changed; refresh and try again';
  end if;
  v_balance := (f ->> 'balance_minor')::bigint;
  if p_amount_minor > v_balance then raise exception 'payment exceeds remaining balance'; end if;

  if p_amount_minor = v_balance then
    v_kind := 'full';
  elsif p_kind = 'full' then
    raise exception 'full payment must equal the remaining balance';
  elsif p_kind = 'down_payment' then
    if (f ->> 'received_minor')::bigint > 0 then
      raise exception 'a down payment has already been recorded; use partial payment';
    end if;
    v_kind := 'down_payment';
  else
    v_kind := 'partial';
  end if;

  b := public._ensure_billing_account(p_type, p_id);
  if p_type = 'hotel' then
    v_folio := public._ensure_hotel_folio(p_id);
    if exists (select 1 from public.guest_folios where id = v_folio and status <> 'open') then
      raise exception 'folio closed';
    end if;
  end if;

  insert into public.billing_entries (
    account_id, organization_id, business_id, branch_id, entry_type, kind,
    amount_minor, method, reference, created_by, idempotency_key, request_data
  ) values (
    b.id, b.organization_id, b.business_id, b.branch_id, 'receipt', v_kind,
    p_amount_minor, p_method, nullif(btrim(p_reference), ''), auth.uid(),
    p_idempotency_key, v_request
  ) returning id into v_entry;

  if p_type = 'hotel' then
    insert into public.folio_lines (
      folio_id, organization_id, business_id, branch_id, entry_type,
      amount_minor, description, business_division, created_by, billing_entry_id, created_at
    ) values (
      v_folio, b.organization_id, b.business_id, b.branch_id,
      case when v_kind = 'down_payment' then 'deposit' else 'payment' end,
      -p_amount_minor,
      case v_kind when 'down_payment' then 'Down payment' when 'partial' then 'Partial payment' else 'Full payment' end
        || format(' (%s)', p_method),
      'hotel', auth.uid(), v_entry, clock_timestamp()
    );
  end if;

  if p_type = 'event' then
    update public.event_reservations
    set status = 'confirmed', confirmed_at = coalesce(confirmed_at, now())
    where inquiry_id = p_id and status = 'pending_deposit'
      and (f ->> 'net_paid_minor')::bigint + p_amount_minor >= deposit_minor;
    if found then
      update public.event_inquiries set status = 'reserved'
      where id = p_id and status = 'quoted';
    end if;
  end if;

  perform public.write_audit_log(
    b.organization_id, b.branch_id, 'billing.payment.record', p_type, p_id,
    jsonb_build_object('payment_id', v_entry, 'amount_minor', p_amount_minor,
                       'method', p_method, 'kind', v_kind)
  );
  return jsonb_build_object('payment_id', v_entry, 'duplicate', false);
end;
$$;

-- Finalize a salon or event booking into one POS sale, applying earlier payments.
create or replace function public.finalize_booking_sale(
  p_type text,
  p_id uuid,
  p_lines jsonb default null,
  p_amount_minor bigint default 0,
  p_method text default 'cash',
  p_kind text default 'partial',
  p_reference text default null,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  b public.billing_accounts;
  f jsonb;
  v_lines jsonb;
  v_sale uuid;
  v_total bigint;
  v_net bigint;
  v_payment jsonb;
  v_key text;
begin
  if p_type not in ('appointment', 'event') then
    raise exception 'only salon appointments and events can be posted as booking sales';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 200 then
    raise exception 'idempotency key required';
  end if;
  t := public._lock_billing_target(p_type, p_id);
  perform public._require_branch_capability((t ->> 'branch_id')::uuid, 'module.pos.use');

  v_key := 'booking-sale:' || p_type || ':' || p_id::text;
  if t ->> 'sale_id' is not null then
    if exists (
      select 1 from public.sales s where s.id = (t ->> 'sale_id')::uuid
      and s.checkout_request ->> 'idempotency_key' = p_idempotency_key
      and s.checkout_request = jsonb_build_object(
        'idempotency_key', p_idempotency_key, 'lines', p_lines,
        'amount', p_amount_minor, 'method', p_method, 'kind', p_kind,
        'reference', nullif(btrim(p_reference), ''))
    ) then
      return jsonb_build_object(
        'sale_id', t ->> 'sale_id',
        'payment_id', (select id from public.billing_entries where idempotency_key = v_key),
        'duplicate', true
      );
    end if;
    raise exception 'booking already has a posted sale';
  end if;

  if t ->> 'status' in ('cancelled', 'no_show') then
    raise exception 'cannot post a sale for this booking';
  end if;
  if p_type = 'event' and t ->> 'base_total_minor' is null then
    raise exception 'confirm the event with a quote before posting a sale';
  end if;
  if p_amount_minor is null or p_amount_minor < 0 then raise exception 'invalid payment amount'; end if;
  if p_method is null or p_method not in ('cash', 'card', 'transfer', 'other') then
    raise exception 'invalid payment method';
  end if;

  b := public._ensure_billing_account(p_type, p_id);
  v_lines := p_lines;
  if v_lines is null then
    if p_type <> 'appointment' then raise exception 'select POS items for the event sale'; end if;
    v_lines := jsonb_build_array(jsonb_build_object(
      'catalog_item_id', t ->> 'catalog_item_id',
      'quantity', 1,
      'unit_price_minor_override', (t ->> 'base_total_minor')::bigint,
      'line_discount_minor', 0
    ));
  end if;

  v_sale := public.checkout_sale(
    (t ->> 'branch_id')::uuid,
    (t ->> 'customer_id')::uuid,
    v_lines,
    p_method,
    v_key
  );
  -- Replace the checkout's automatic full receipt with the actual booking ledger.
  delete from public.payments where sale_id = v_sale;
  update public.sales
  set settlement_type = 'booking',
      checkout_request = jsonb_build_object(
        'idempotency_key', p_idempotency_key, 'lines', p_lines,
        'amount', p_amount_minor, 'method', p_method, 'kind', p_kind,
        'reference', nullif(btrim(p_reference), ''))
  where id = v_sale
  returning total_minor into v_total;

  update public.billing_accounts set sale_id = v_sale where id = b.id;

  f := public._billing_financials(p_type, p_id);
  v_net := (f ->> 'net_paid_minor')::bigint;
  if v_net > v_total then
    raise exception 'sale total is less than payments already received';
  end if;

  if p_amount_minor > 0 then
    v_payment := public.record_billing_payment(
      p_type, p_id, p_amount_minor, p_method, p_kind, p_reference, v_key, v_total
    );
  end if;

  if p_type = 'appointment' then
    update public.service_completions set sale_id = v_sale
    where appointment_id = p_id and sale_id is null;
  end if;

  perform public.write_audit_log(
    b.organization_id, b.branch_id, 'billing.booking.finalize', p_type, p_id,
    jsonb_build_object('sale_id', v_sale, 'total_minor', v_total)
  );
  return jsonb_build_object(
    'sale_id', v_sale, 'payment_id', v_payment ->> 'payment_id', 'duplicate', false
  );
end;
$$;

create or replace function public._link_completion_sale()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.sale_id is null then
    select b.sale_id into new.sale_id from public.billing_accounts b
    where b.appointment_id = new.appointment_id;
  end if;
  return new;
end;
$$;
create trigger service_completions_link_sale before insert on public.service_completions
for each row execute function public._link_completion_sale();

-- Standalone POS checkout with full, partial, down, or no initial payment.
create or replace function public.checkout_pos_sale(
  p_branch_id uuid,
  p_customer_id uuid,
  p_lines jsonb,
  p_payment_method text,
  p_idempotency_key text,
  p_amount_minor bigint default null,
  p_kind text default 'partial',
  p_reference text default null
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_sale public.sales;
  v_id uuid;
  v_request jsonb;
  v_existed boolean;
  v_payment jsonb;
begin
  perform public._require_branch_capability(p_branch_id, 'module.pos.use');
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 200 then
    raise exception 'idempotency key required';
  end if;
  perform pg_advisory_xact_lock(hashtext('checkout:' || p_idempotency_key));
  v_request := jsonb_build_object(
    'customer_id', p_customer_id, 'lines', p_lines, 'method', p_payment_method,
    'amount', p_amount_minor, 'kind', p_kind, 'reference', nullif(btrim(p_reference), '')
  );

  select * into v_sale from public.sales where idempotency_key = p_idempotency_key;
  v_existed := found;
  if v_existed then
    if v_sale.branch_id <> p_branch_id or v_sale.checkout_request is distinct from v_request then
      raise exception 'idempotency key already used';
    end if;
    return jsonb_build_object(
      'sale_id', v_sale.id,
      'payment_id', (select id from public.billing_entries where idempotency_key = 'pos:' || v_sale.id::text),
      'duplicate', true
    );
  end if;

  v_id := public.checkout_sale(p_branch_id, p_customer_id, p_lines, p_payment_method, p_idempotency_key);
  update public.sales set checkout_request = v_request where id = v_id returning * into v_sale;

  if p_amount_minor is not null then
    if p_amount_minor < 0 or p_amount_minor > v_sale.total_minor then
      raise exception 'payment must be between zero and the sale total';
    end if;
    if p_amount_minor < v_sale.total_minor then
      if p_customer_id is null then
        raise exception 'select a registered customer for an unpaid or partial sale';
      end if;
      delete from public.payments where sale_id = v_id;
      perform public._ensure_billing_account('sale', v_id);
      if p_amount_minor > 0 then
        v_payment := public.record_billing_payment(
          'sale', v_id, p_amount_minor, p_payment_method, p_kind, p_reference,
          'pos:' || v_id::text, v_sale.total_minor
        );
      end if;
    end if;
  end if;

  return jsonb_build_object('sale_id', v_id, 'payment_id', v_payment ->> 'payment_id', 'duplicate', false);
end;
$$;

-- Mark room charges explicitly so unpaid sales are never mistaken for folio charges.
create or replace function public._mark_folio_sale()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.source_sale_id is not null then
    update public.sales set settlement_type = 'folio' where id = new.source_sale_id;
  end if;
  return new;
end;
$$;
create trigger folio_lines_mark_sale after insert on public.folio_lines
for each row when (new.source_sale_id is not null)
execute function public._mark_folio_sale();

create or replace function public._booking_cancel_block(p_type text, p_id uuid)
returns text
language plpgsql stable security definer set search_path = public
as $$
declare
  t jsonb := public._billing_target(p_type, p_id);
  f jsonb;
  v_branch uuid;
begin
  if t is null then return 'Booking not found'; end if;
  v_branch := (t ->> 'branch_id')::uuid;
  if t ->> 'status' = 'cancelled' then return 'Booking is already cancelled'; end if;
  if p_type = 'appointment' and t ->> 'status' not in ('scheduled', 'booked') then
    return 'Only scheduled or booked appointments can be cancelled';
  elsif p_type = 'event' and t ->> 'status' not in ('inquiry', 'quoted', 'reserved') then
    return 'Settled events cannot be cancelled';
  elsif p_type = 'hotel' and t ->> 'status' not in ('inquiry', 'confirmed') then
    return 'Only hotel reservations before check-in can be cancelled';
  elsif p_type not in ('appointment', 'event', 'hotel') then
    return 'This record is not a booking';
  end if;

  if not public.branch_has_capability(v_branch, 'module.calendar.manage') then
    return 'You do not have permission to cancel bookings';
  end if;

  f := public._billing_financials(p_type, p_id);
  if t ->> 'sale_id' is not null then
    if not exists (
      select 1 from public.sales s
      where s.id = (t ->> 'sale_id')::uuid
        and (s.status = 'voided' or (
          s.total_minor > 0 and
          coalesce((select sum(sr.total_refunded_minor) from public.sale_refunds sr where sr.sale_id = s.id), 0) >= s.total_minor
        ))
    ) then
      return 'This booking has a posted sale. Refund the sale before cancelling';
    end if;
  end if;

  if p_type = 'hotel' and exists (
    select 1 from public.folio_lines fl
    join public.guest_folios gf on gf.id = fl.folio_id
    where gf.stay_id = p_id and fl.source_sale_id is not null
  ) then
    return 'This stay has room charges and cannot be cancelled';
  end if;

  if coalesce((f ->> 'net_paid_minor')::bigint, 0) > 0 and not public._branch_is_manager(v_branch) then
    return 'A manager must cancel a booking that has payments';
  end if;
  return null;
end;
$$;

create or replace function public._guard_booking_cancellation()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_type text;
  v_block text;
begin
  v_type := case tg_table_name
    when 'appointments' then 'appointment'
    when 'event_inquiries' then 'event'
    when 'hotel_stays' then 'hotel' end;

  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'cancelled bookings cannot be reopened';
  end if;
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    v_block := public._booking_cancel_block(v_type, old.id);
    if v_block is not null then raise exception '%', v_block; end if;
  end if;

  return new;
end;
$$;

create or replace function public._record_booking_cancellation()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_type text;
  v_reason text;
  v_folio public.guest_folios;
  v_charges bigint;
begin
  v_type := case tg_table_name
    when 'appointments' then 'appointment'
    when 'event_inquiries' then 'event'
    when 'hotel_stays' then 'hotel' end;
  v_reason := coalesce(nullif(btrim(current_setting('app.booking_cancel_reason', true)), ''),
                       'Cancelled from schedule');

  insert into public.booking_cancellations (
    organization_id, business_id, branch_id, booking_type, booking_id,
    previous_status, reason, cancelled_by
  ) values (
    new.organization_id, new.business_id, new.branch_id, v_type, new.id,
    old.status, v_reason, auth.uid()
  );

  if v_type = 'event' then
    update public.event_reservations set status = 'cancelled' where inquiry_id = new.id;
  elsif v_type = 'hotel' then
    select * into v_folio from public.guest_folios where stay_id = new.id for update;
    if found then
      select coalesce(sum(amount_minor), 0) into v_charges
      from public.folio_lines
      where folio_id = v_folio.id
        and entry_type in ('room_charge', 'service_charge', 'discount', 'adjustment')
        and not is_payment_refund;
      if v_charges <> 0 then
        insert into public.folio_lines (
          folio_id, organization_id, business_id, branch_id, entry_type,
          amount_minor, description, business_division, created_by
        ) values (
          v_folio.id, new.organization_id, new.business_id, new.branch_id,
          'adjustment', -v_charges, 'Cancellation reversal', 'hotel', auth.uid()
        );
      end if;
      update public.guest_folios set status = 'closed', closed_at = coalesce(closed_at, now())
      where id = v_folio.id;
    end if;
  end if;

  perform public.write_audit_log(
    new.organization_id, new.branch_id, 'booking.cancel', v_type, new.id,
    jsonb_build_object('previous_status', old.status, 'reason', v_reason)
  );
  return new;
end;
$$;

create trigger appointments_cancel_guard before update of status on public.appointments
for each row execute function public._guard_booking_cancellation();
create trigger event_inquiries_cancel_guard before update of status on public.event_inquiries
for each row execute function public._guard_booking_cancellation();
create trigger hotel_stays_cancel_guard before update of status on public.hotel_stays
for each row execute function public._guard_booking_cancellation();

create trigger appointments_cancel_record after update of status on public.appointments
for each row when (new.status = 'cancelled' and old.status is distinct from 'cancelled')
execute function public._record_booking_cancellation();
create trigger event_inquiries_cancel_record after update of status on public.event_inquiries
for each row when (new.status = 'cancelled' and old.status is distinct from 'cancelled')
execute function public._record_booking_cancellation();
create trigger hotel_stays_cancel_record after update of status on public.hotel_stays
for each row when (new.status = 'cancelled' and old.status is distinct from 'cancelled')
execute function public._record_booking_cancellation();

-- Preserve booking history: API users cancel bookings instead of deleting rows.
revoke delete, truncate on public.appointments, public.event_inquiries, public.hotel_stays
  from anon, authenticated;

create or replace function public.cancel_scheduled_booking(
  p_type text,
  p_id uuid,
  p_reason text
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  v_block text;
begin
  if p_type is null or p_type not in ('appointment', 'event', 'hotel') then
    raise exception 'invalid booking type';
  end if;
  t := public._lock_billing_target(p_type, p_id);
  perform public._require_branch_capability((t ->> 'branch_id')::uuid, 'module.calendar.manage');
  if p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then
    raise exception 'enter a cancellation reason of 1 to 500 characters';
  end if;
  if t ->> 'status' = 'cancelled' then
    return jsonb_build_object('status', 'cancelled', 'duplicate', true);
  end if;
  v_block := public._booking_cancel_block(p_type, p_id);
  if v_block is not null then raise exception '%', v_block; end if;

  perform set_config('app.booking_cancel_reason', btrim(p_reason), true);
  if p_type = 'appointment' then
    update public.appointments set status = 'cancelled' where id = p_id;
  elsif p_type = 'event' then
    update public.event_inquiries set status = 'cancelled' where id = p_id;
  else
    update public.hotel_stays set status = 'cancelled' where id = p_id;
  end if;
  perform set_config('app.booking_cancel_reason', '', true);
  return jsonb_build_object('status', 'cancelled', 'duplicate', false);
end;
$$;

-- Refund money retained on a cancelled booking. Separate from cancellation.
create or replace function public.refund_cancelled_booking(
  p_type text,
  p_id uuid,
  p_amount_minor bigint,
  p_method text,
  p_reason text,
  p_idempotency_key text
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  f jsonb;
  b public.billing_accounts;
  e public.billing_entries;
  v_id uuid;
  v_request jsonb;
  v_folio uuid;
begin
  if p_type is null or p_type not in ('appointment', 'event', 'hotel') then
    raise exception 'invalid booking type';
  end if;
  t := public._lock_billing_target(p_type, p_id);
  if not public._branch_is_manager((t ->> 'branch_id')::uuid) then
    raise exception 'permission denied';
  end if;
  if p_idempotency_key is null or char_length(btrim(p_idempotency_key)) not between 1 and 200 then
    raise exception 'idempotency key required';
  end if;
  perform pg_advisory_xact_lock(hashtext('billing:' || p_idempotency_key));
  v_request := jsonb_build_object('refund', true, 'type', p_type, 'id', p_id,
    'amount', p_amount_minor, 'method', p_method, 'reason', btrim(p_reason));
  select * into e from public.billing_entries where idempotency_key = p_idempotency_key;
  if found then
    if e.request_data <> v_request then raise exception 'idempotency key already used'; end if;
    return jsonb_build_object('refund_id', e.id, 'duplicate', true);
  end if;

  if t ->> 'status' <> 'cancelled' then raise exception 'booking is not cancelled'; end if;
  if p_method is null or p_method not in ('cash', 'card', 'transfer', 'other') then
    raise exception 'invalid payment method';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) not between 1 and 300 then
    raise exception 'enter a refund reason of 1 to 300 characters';
  end if;
  f := public._billing_financials(p_type, p_id);
  if p_amount_minor is null or p_amount_minor <= 0
     or p_amount_minor > coalesce((f ->> 'credit_minor')::bigint, 0) then
    raise exception 'refund exceeds the remaining credit';
  end if;

  b := public._ensure_billing_account(p_type, p_id);
  insert into public.billing_entries (
    account_id, organization_id, business_id, branch_id, entry_type, kind,
    amount_minor, method, reference, created_by, idempotency_key, request_data
  ) values (
    b.id, b.organization_id, b.business_id, b.branch_id, 'refund', 'refund',
    p_amount_minor, p_method, btrim(p_reason), auth.uid(), p_idempotency_key, v_request
  ) returning id into v_id;

  if p_type = 'hotel' then
    select id into v_folio from public.guest_folios where stay_id = p_id for update;
    insert into public.folio_lines (
      folio_id, organization_id, business_id, branch_id, entry_type,
      amount_minor, description, business_division, created_by,
      billing_entry_id, is_payment_refund
    ) values (
      v_folio, b.organization_id, b.business_id, b.branch_id, 'adjustment',
      p_amount_minor, format('Refund (%s)', p_method), 'hotel', auth.uid(), v_id, true
    );
  end if;

  perform public.write_audit_log(
    b.organization_id, b.branch_id, 'billing.refund.record', p_type, p_id,
    jsonb_build_object('refund_id', v_id, 'amount_minor', p_amount_minor, 'method', p_method)
  );
  return jsonb_build_object('refund_id', v_id, 'duplicate', false);
end;
$$;

-- Existing sale refunds must not return more money than was collected on partially paid sales.
create or replace function public._check_sale_refund_collection()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  s public.sales;
  v_received bigint;
  v_refunded bigint;
  v_account uuid;
begin
  select * into s from public.sales where id = new.sale_id for update;
  select id into v_account from public.billing_accounts where sale_id = s.id;
  if s.settlement_type = 'folio' then return new; end if;
  if v_account is null then return new; end if;

  select
    coalesce((select sum(amount_minor) from public.payments where sale_id = s.id), 0)
    + coalesce((select sum(amount_minor) from public.billing_entries
                where account_id = v_account and entry_type = 'receipt'), 0)
  into v_received;
  select
    coalesce((select sum(total_refunded_minor) from public.sale_refunds where sale_id = s.id), 0)
    + coalesce((select sum(amount_minor) from public.billing_entries
                where account_id = v_account and entry_type = 'refund'), 0)
  into v_refunded;

  if v_refunded > v_received then
    raise exception 'refund exceeds payments received';
  end if;
  return new;
end;
$$;

create constraint trigger sale_refunds_check_collection
after insert or update on public.sale_refunds
deferrable initially deferred
for each row execute function public._check_sale_refund_collection();

create or replace function public.link_booking_customer(
  p_type text,
  p_id uuid,
  p_customer_id uuid default null,
  p_create boolean default false
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  t jsonb;
  v_customer uuid := p_customer_id;
  v_branch uuid;
begin
  if p_type is null or p_type not in ('appointment', 'event', 'hotel') then
    raise exception 'invalid booking type';
  end if;
  t := public._lock_billing_target(p_type, p_id);
  v_branch := (t ->> 'branch_id')::uuid;
  perform public._require_branch_capability(v_branch, 'module.customers.manage');

  if t ->> 'customer_id' is not null then
    if (t ->> 'customer_id')::uuid = p_customer_id then
      return jsonb_build_object('customer_id', p_customer_id);
    end if;
    raise exception 'booking is already linked to a customer';
  end if;

  if p_create then
    insert into public.customers (organization_id, business_id, branch_id, full_name, email, phone)
    values (
      (t ->> 'organization_id')::uuid, (t ->> 'business_id')::uuid, v_branch,
      t ->> 'customer_name', nullif(t ->> 'email', ''), nullif(t ->> 'phone', '')
    ) returning id into v_customer;
  end if;

  if v_customer is null or not exists (
    select 1 from public.customers c
    where c.id = v_customer and c.branch_id = v_branch
      and c.organization_id = (t ->> 'organization_id')::uuid
      and c.business_id = (t ->> 'business_id')::uuid
  ) then
    raise exception 'customer not found in branch';
  end if;

  if p_type = 'appointment' then
    update public.appointments set customer_id = v_customer where id = p_id;
  elsif p_type = 'event' then
    update public.event_inquiries set customer_id = v_customer where id = p_id;
  else
    update public.hotel_stays set customer_id = v_customer where id = p_id;
    update public.sales s set customer_id = v_customer
    where s.customer_id is null and s.branch_id = v_branch
      and exists (
        select 1 from public.folio_lines fl
        join public.guest_folios gf on gf.id = fl.folio_id
        where gf.stay_id = p_id and fl.source_sale_id = s.id
      );
  end if;

  if t ->> 'sale_id' is not null then
    update public.sales set customer_id = v_customer
    where id = (t ->> 'sale_id')::uuid and customer_id is null;
  end if;

  perform public.write_audit_log(
    (t ->> 'organization_id')::uuid, v_branch, 'booking.customer.link', p_type, p_id,
    jsonb_build_object('customer_id', v_customer, 'created', coalesce(p_create, false))
  );
  return jsonb_build_object('customer_id', v_customer);
end;
$$;

create or replace function public._billing_document(p_type text, p_id uuid, p_detail boolean default false)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  t jsonb := public._billing_target(p_type, p_id);
  f jsonb;
  v_branch uuid;
  v_block text;
  v_history jsonb := '[]'::jsonb;
  v_cancel jsonb;
  v_can_pay boolean;
begin
  if t is null then return null; end if;
  v_branch := (t ->> 'branch_id')::uuid;
  f := public._billing_financials(p_type, p_id);
  if p_type in ('appointment', 'event', 'hotel') then
    v_block := public._booking_cancel_block(p_type, p_id);
  end if;

  v_can_pay := public.branch_has_capability(v_branch, 'module.pos.use')
    and coalesce((f ->> 'balance_minor')::bigint, 0) > 0
    and t ->> 'status' not in ('cancelled', 'voided')
    and (p_type <> 'hotel' or t ->> 'status' in ('confirmed', 'checked_in'))
    and (p_type <> 'sale' or t ->> 'linked_type' is null);

  if p_detail then
    if p_type = 'hotel' then
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', fl.id,
        'entry_type', case when fl.is_payment_refund then 'refund' else 'receipt' end,
        'kind', coalesce(be.kind, case
          when fl.is_payment_refund then 'refund'
          when fl.entry_type = 'deposit' then 'down_payment' else 'full' end),
        'amount_minor', abs(fl.amount_minor),
        'method', be.method,
        'description', fl.description,
        'reference', be.reference,
        'created_at', fl.created_at
      ) order by fl.created_at, fl.id), '[]'::jsonb)
      into v_history
      from public.folio_lines fl
      left join public.billing_entries be on be.id = fl.billing_entry_id
      where fl.folio_id = (t ->> 'folio_id')::uuid
        and (fl.entry_type in ('payment', 'deposit') or fl.is_payment_refund);
    else
      select coalesce(jsonb_agg(x.item order by x.created_at, x.id), '[]'::jsonb)
      into v_history
      from (
        select p.id, p.created_at, jsonb_build_object(
          'id', p.id, 'entry_type', 'receipt', 'kind', 'full',
          'amount_minor', p.amount_minor, 'method', p.method,
          'description', 'POS payment', 'created_at', p.created_at
        ) as item
        from public.payments p where p.sale_id = (t ->> 'sale_id')::uuid
        union all
        select be.id, be.created_at, jsonb_build_object(
          'id', be.id, 'entry_type', be.entry_type, 'kind', be.kind,
          'amount_minor', be.amount_minor, 'method', be.method,
          'description', case be.kind
            when 'down_payment' then 'Down payment'
            when 'partial' then 'Partial payment'
            when 'full' then 'Full payment' else 'Refund' end,
          'reference', be.reference, 'created_at', be.created_at
        )
        from public.billing_entries be where be.account_id = (t ->> 'account_id')::uuid
        union all
        select sr.id, sr.created_at, jsonb_build_object(
          'id', sr.id, 'entry_type', 'refund', 'kind', 'refund',
          'amount_minor', sr.total_refunded_minor,
          'description', 'Sale refund', 'reference', sr.reason, 'created_at', sr.created_at
        )
        from public.sale_refunds sr where sr.sale_id = (t ->> 'sale_id')::uuid
      ) x;
    end if;

    select jsonb_build_object('reason', c.reason, 'cancelled_at', c.cancelled_at)
    into v_cancel
    from public.booking_cancellations c
    where c.booking_type = p_type and c.booking_id = p_id;
  end if;

  return t || jsonb_build_object(
    'financials', f,
    'can_cancel', p_type in ('appointment', 'event', 'hotel') and v_block is null,
    'cancel_block', v_block,
    'can_pay', v_can_pay,
    'can_finalize', p_type in ('appointment', 'event')
       and t ->> 'sale_id' is null
       and t ->> 'status' not in ('cancelled', 'no_show')
       and f ->> 'total_minor' is not null
       and public.branch_has_capability(v_branch, 'module.pos.use'),
    'can_link_customer', p_type in ('appointment', 'event', 'hotel')
       and t ->> 'customer_id' is null
       and public.branch_has_capability(v_branch, 'module.customers.manage'),
    'can_refund', p_type in ('appointment', 'event', 'hotel')
       and t ->> 'status' = 'cancelled'
       and coalesce((f ->> 'credit_minor')::bigint, 0) > 0
       and public._branch_is_manager(v_branch)
  ) || case when p_detail then jsonb_build_object(
       'history', v_history, 'cancellation', v_cancel
     ) else '{}'::jsonb end;
end;
$$;

create or replace function public.get_billing_detail(p_type text, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare t jsonb;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  t := public._billing_target(p_type, p_id);
  if t is null or not public._can_view_billing((t ->> 'branch_id')::uuid) then
    raise exception 'booking not found or access denied';
  end if;
  return public._billing_document(p_type, p_id, true);
end;
$$;

create or replace function public.list_branch_bookings(
  p_branch_id uuid,
  p_from date default null,
  p_to date default null,
  p_include_cancelled boolean default false,
  p_search text default null,
  p_limit integer default 500,
  p_offset integer default 0
)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_result jsonb;
begin
  if auth.uid() is null or not public._can_view_billing(p_branch_id) then
    raise exception 'permission denied';
  end if;

  with refs as (
    select 'appointment'::text as type, a.id,
           (a.start_at at time zone 'Asia/Manila')::date as d1,
           (a.start_at at time zone 'Asia/Manila')::date as d2,
           a.status, a.start_at as sort_at
    from public.appointments a where a.branch_id = p_branch_id
    union all
    select 'event', e.id, e.event_date, e.event_date, e.status,
           e.event_date::timestamp at time zone 'Asia/Manila'
    from public.event_inquiries e where e.branch_id = p_branch_id
    union all
    select 'hotel', h.id, h.check_in, h.check_out - 1, h.status,
           h.check_in::timestamp at time zone 'Asia/Manila'
    from public.hotel_stays h where h.branch_id = p_branch_id
  ),
  filtered as (
    select r.*, public._billing_target(r.type, r.id) as t
    from refs r
    where (p_from is null or r.d2 >= p_from)
      and (p_to is null or r.d1 <= p_to)
      and (coalesce(p_include_cancelled, false) or r.status <> 'cancelled')
  ),
  searched as (
    select * from filtered
    where nullif(btrim(p_search), '') is null
       or position(lower(btrim(p_search)) in lower(
            coalesce(t ->> 'customer_name', '') || ' ' ||
            coalesce(t ->> 'title', '') || ' ' ||
            coalesce(t ->> 'booking_ref', ''))) > 0
  ),
  page as (
    select * from searched
    order by sort_at, id
    limit least(greatest(coalesce(p_limit, 500), 1), 1000)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(public._billing_document(type, id, false) order by sort_at, id)
                       from page), '[]'::jsonb),
    'total', (select count(*) from searched)
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public.list_sales_billing(p_branch_id uuid, p_sale_ids uuid[])
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public._can_view_billing(p_branch_id) then
    raise exception 'permission denied';
  end if;
  if coalesce(array_length(p_sale_ids, 1), 0) > 100 then
    raise exception 'too many sales';
  end if;
  return coalesce((
    select jsonb_agg(public._billing_document('sale', s.id, false) order by s.posted_at desc)
    from public.sales s
    where s.branch_id = p_branch_id and s.id = any(p_sale_ids)
  ), '[]'::jsonb);
end;
$$;

create or replace function public.get_customer_spending(
  p_customer_id uuid,
  p_from date default null,
  p_to date default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  c public.customers;
  v_result jsonb;
begin
  select * into c from public.customers where id = p_customer_id;
  if c.id is null then raise exception 'customer not found or access denied'; end if;
  perform public._require_branch_capability(c.branch_id, 'module.customers.manage');
  if p_from is not null and p_to is not null and p_from > p_to then
    raise exception 'invalid date range';
  end if;

  with refs as (
    select 'appointment'::text as type, a.id from public.appointments a
      where a.customer_id = c.id and a.branch_id = c.branch_id
    union all
    select 'event', e.id from public.event_inquiries e
      where e.customer_id = c.id and e.branch_id = c.branch_id
    union all
    select 'hotel', h.id from public.hotel_stays h
      where h.customer_id = c.id and h.branch_id = c.branch_id
    union all
    select 'sale', s.id from public.sales s
      where s.branch_id = c.branch_id
        and (
          s.customer_id = c.id
          or (s.customer_id is null and exists (
            select 1 from public.folio_lines fl
            join public.guest_folios gf on gf.id = fl.folio_id
            join public.hotel_stays h on h.id = gf.stay_id
            where fl.source_sale_id = s.id and h.customer_id = c.id and h.branch_id = c.branch_id
          ))
        )
        and not exists (
          select 1 from public.billing_accounts b
          left join public.appointments a on a.id = b.appointment_id
          left join public.event_inquiries e on e.id = b.event_inquiry_id
          where b.sale_id = s.id
            and (a.customer_id = c.id or e.customer_id = c.id)
        )
  ),
  docs as (
    select r.type, r.id, public._billing_target(r.type, r.id) as t,
           public._billing_financials(r.type, r.id) as f
    from refs r
  ),
  entries as (
    select d.*,
      case
        when d.t ->> 'status' = 'voided' then 0
        when d.type = 'hotel' then coalesce((
          select sum(fl.amount_minor)
          from public.folio_lines fl
          where fl.folio_id = (d.t ->> 'folio_id')::uuid
            and fl.source_sale_id is null
            and fl.entry_type in ('room_charge', 'service_charge', 'discount', 'adjustment')
            and not fl.is_payment_refund
        ), case when d.t ->> 'status' = 'cancelled' then 0
                when d.t ->> 'folio_id' is null then (d.f ->> 'total_minor')::bigint
                else 0 end)
        when d.t ->> 'status' = 'cancelled' then 0
        else greatest(coalesce((d.f ->> 'total_minor')::bigint, 0)
          - coalesce((select sum(sr.total_refunded_minor) from public.sale_refunds sr
                      where sr.sale_id = (d.t ->> 'sale_id')::uuid), 0), 0)
      end as charges,
      case
        when d.type = 'sale' and (d.f ->> 'charged_to_room')::boolean then
          case when exists (
            select 1 from public.hotel_stays h
            where h.id = (d.t ->> 'linked_id')::uuid
              and h.customer_id = c.id and h.branch_id = c.branch_id
          ) then 0 else coalesce((d.f ->> 'balance_minor')::bigint, 0) end
        else coalesce((d.f ->> 'balance_minor')::bigint, 0)
      end as outstanding
    from docs d
    where (p_from is null or (d.t ->> 'date')::date >= p_from)
      and (p_to is null or (d.t ->> 'date')::date <= p_to)
  ),
  page as (
    select * from entries
    order by (t ->> 'date') desc, id
    limit least(greatest(coalesce(p_limit, 20), 1), 100)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
    'customer', jsonb_build_object(
      'id', c.id, 'full_name', c.full_name, 'email', c.email, 'phone', c.phone,
      'created_at', c.created_at,
      'branch_name', (select name from public.branches where id = c.branch_id)
    ),
    'summary', jsonb_build_object(
      'received_minor', coalesce((select sum((f ->> 'received_minor')::bigint) from entries where t ->> 'status' <> 'voided'), 0),
      'refunded_minor', coalesce((select sum((f ->> 'refunded_minor')::bigint) from entries where t ->> 'status' <> 'voided'), 0),
      'net_paid_minor', coalesce((select sum((f ->> 'net_paid_minor')::bigint) from entries where t ->> 'status' <> 'voided'), 0),
      'charges_minor', coalesce((select sum(charges) from entries), 0),
      'outstanding_minor', coalesce((select sum(outstanding) from entries), 0),
      'count', (select count(*) from entries)
    ),
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'type', p.type, 'id', p.id, 'title', p.t ->> 'title',
          'date', p.t ->> 'date', 'status', p.t ->> 'status',
          'financials', p.f
        ) order by (p.t ->> 'date') desc, p.id
      ) from page p
    ), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;

create or replace function public._branch_kpi_core(
  p_branch_id uuid,
  p_from date,
  p_to date,
  p_include_payroll boolean
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_bounds record;
  v_gross bigint := 0;
  v_discounts bigint := 0;
  v_refunds bigint := 0;
  v_collections bigint := 0;
  v_expenses bigint := 0;
  v_payroll_net bigint := 0;
  v_appt_total int := 0;
  v_appt_completed int := 0;
  v_inquiries int := 0;
  v_inquiries_converted int := 0;
  v_hotel_occ int := 0;
  v_hotel_avail int := 0;
  v_low_stock int := 0;
  v_repeat_customers int := 0;
  v_days int;
  v_room_count int;
begin
  select * into v_bounds from public._period_bounds(p_from, p_to);
  v_days := (p_to - p_from + 1);

  select coalesce(sum(s.total_minor), 0), coalesce(sum(s.discount_minor), 0)
  into v_gross, v_discounts
  from public.sales s
  where s.branch_id = p_branch_id
    and s.status = 'posted'
    and s.posted_at >= v_bounds.ts_from
    and s.posted_at < v_bounds.ts_to_exclusive;

  select coalesce(sum(r.total_refunded_minor), 0)
  into v_refunds
  from public.sale_refunds r
  where r.branch_id = p_branch_id
    and r.created_at >= v_bounds.ts_from
    and r.created_at < v_bounds.ts_to_exclusive;

  select coalesce(sum(p.amount_minor), 0)
  into v_collections
  from public.payments p
  join public.sales s on s.id = p.sale_id
  where p.branch_id = p_branch_id
    and s.status = 'posted'
    and p.created_at >= v_bounds.ts_from
    and p.created_at < v_bounds.ts_to_exclusive;

  -- Include booking receipts and refunds, plus historical hotel folio collections.
  select v_collections
    + coalesce((
      select sum(case when be.entry_type = 'receipt' then be.amount_minor else -be.amount_minor end)
      from public.billing_entries be
      where be.branch_id = p_branch_id
        and be.created_at >= v_bounds.ts_from and be.created_at < v_bounds.ts_to_exclusive
    ), 0)
    + coalesce((
      select -sum(fl.amount_minor)
      from public.folio_lines fl
      where fl.branch_id = p_branch_id
        and fl.entry_type in ('payment', 'deposit')
        and fl.billing_entry_id is null
        and fl.created_at >= v_bounds.ts_from and fl.created_at < v_bounds.ts_to_exclusive
    ), 0)
  into v_collections;

  select coalesce(sum(e.amount_minor), 0)
  into v_expenses
  from public.expenses e
  where e.branch_id = p_branch_id
    and e.expense_date between p_from and p_to;

  if p_include_payroll then
    select coalesce(sum(l.net_minor), 0)
    into v_payroll_net
    from public.payroll_lines l
    join public.payroll_runs r on r.id = l.payroll_run_id
    where l.branch_id = p_branch_id
      and r.status in ('approved', 'paid')
      and r.period_start <= p_to
      and r.period_end >= p_from;
  end if;

  select count(*), count(*) filter (where a.status = 'completed')
  into v_appt_total, v_appt_completed
  from public.appointments a
  where a.branch_id = p_branch_id
    and a.start_at >= v_bounds.ts_from
    and a.start_at < v_bounds.ts_to_exclusive
    and a.status <> 'cancelled';

  select count(*), count(*) filter (where i.status in ('reserved', 'settled'))
  into v_inquiries, v_inquiries_converted
  from public.event_inquiries i
  where i.branch_id = p_branch_id
    and i.created_at >= v_bounds.ts_from
    and i.created_at < v_bounds.ts_to_exclusive;

  select coalesce(sum(
    greatest(
      0,
      (least(s.check_out, p_to + 1) - greatest(s.check_in, p_from))
    )
  ), 0)::int
  into v_hotel_occ
  from public.hotel_stays s
  where s.branch_id = p_branch_id
    and s.status in ('confirmed', 'checked_in', 'checked_out')
    and daterange(s.check_in, s.check_out, '[)') && daterange(p_from, p_to + 1, '[)');

  select count(*) into v_room_count
  from public.hotel_rooms hr
  where hr.branch_id = p_branch_id
    and hr.status in ('available', 'occupied');

  v_hotel_avail := v_room_count * v_days;

  select count(*) into v_low_stock
  from (
    select c.id
    from public.catalog_items c
    left join public.stock_balances b
      on b.branch_id = c.branch_id and b.catalog_item_id = c.id
    where c.branch_id = p_branch_id
      and c.track_inventory
      and c.is_active
    group by c.id
    having coalesce(sum(b.quantity_on_hand), 0) < 3
  ) sub;

  select count(*) into v_repeat_customers
  from (
    select s.customer_id
    from public.sales s
    where s.branch_id = p_branch_id
      and s.status = 'posted'
      and s.customer_id is not null
      and s.posted_at >= v_bounds.ts_from
      and s.posted_at < v_bounds.ts_to_exclusive
    group by s.customer_id
    having count(*) > 1
  ) rep;

  return jsonb_build_object(
    'gross_sales_minor', v_gross,
    'discounts_minor', v_discounts,
    'refunds_minor', v_refunds,
    'net_sales_minor', v_gross - v_refunds,
    'collections_minor', v_collections,
    'expenses_minor', v_expenses,
    'payroll_net_minor', case when p_include_payroll then v_payroll_net else null end,
    'operating_result_minor', case
      when p_include_payroll then (v_gross - v_refunds) - v_expenses - v_payroll_net
      else null
    end,
    'appointments_total', v_appt_total,
    'appointments_completed', v_appt_completed,
    'appointment_completion_rate', case
      when v_appt_total > 0 then round((v_appt_completed::numeric / v_appt_total::numeric), 4)
      else null
    end,
    'reception_inquiries', v_inquiries,
    'reception_converted', v_inquiries_converted,
    'inquiry_conversion_rate', case
      when v_inquiries > 0 then round((v_inquiries_converted::numeric / v_inquiries::numeric), 4)
      else null
    end,
    'hotel_occupied_room_nights', v_hotel_occ,
    'hotel_available_room_nights', v_hotel_avail,
    'hotel_occupancy_rate', case
      when v_hotel_avail > 0 then round((v_hotel_occ::numeric / v_hotel_avail::numeric), 4)
      else null
    end,
    'low_stock_skus', v_low_stock,
    'repeat_customers', v_repeat_customers
  );
end;
$$;


alter table public.billing_accounts enable row level security;
alter table public.billing_entries enable row level security;
alter table public.booking_cancellations enable row level security;

revoke all on public.billing_accounts, public.billing_entries, public.booking_cancellations
  from public, anon, authenticated;
grant select on public.billing_accounts, public.billing_entries, public.booking_cancellations
  to authenticated;

create policy billing_accounts_select on public.billing_accounts
  for select to authenticated using (public._can_view_billing(branch_id));
create policy billing_entries_select on public.billing_entries
  for select to authenticated using (public._can_view_billing(branch_id));
create policy booking_cancellations_select on public.booking_cancellations
  for select to authenticated using (public._can_view_billing(branch_id));

create or replace function public._prevent_billing_entry_change()
returns trigger language plpgsql set search_path = public
as $$
begin
  raise exception 'payment history cannot be changed';
end;
$$;
create trigger billing_entries_immutable before update or delete on public.billing_entries
for each row execute function public._prevent_billing_entry_change();

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig, p.proname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = any(array[
      'branch_has_capability', '_branch_is_manager', '_can_view_billing',
      '_require_branch_capability', 'public_book_with_note',
      '_hotel_current_room_amount', '_snapshot_booking_price',
      '_ensure_hotel_folio', '_hotel_checkin_folio', '_billing_target',
      '_billing_financials', '_lock_billing_target', '_ensure_billing_account',
      'record_billing_payment', 'finalize_booking_sale', '_link_completion_sale',
      'checkout_pos_sale', '_mark_folio_sale', '_booking_cancel_block',
      '_guard_booking_cancellation', '_record_booking_cancellation',
      'cancel_scheduled_booking', 'refund_cancelled_booking',
      '_check_sale_refund_collection', 'link_booking_customer',
      '_billing_document', 'get_billing_detail', 'list_branch_bookings',
      'list_sales_billing', 'get_customer_spending', '_prevent_billing_entry_change'
    ])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    if r.proname = any(array[
      'branch_has_capability', 'record_billing_payment', 'finalize_booking_sale',
      'checkout_pos_sale', 'cancel_scheduled_booking', 'refund_cancelled_booking',
      'link_booking_customer', 'get_billing_detail', 'list_branch_bookings',
      'list_sales_billing', 'get_customer_spending'
    ]) then
      execute format('grant execute on function %s to authenticated', r.sig);
    elsif r.proname = 'public_book_with_note' then
      execute format('grant execute on function %s to anon, authenticated', r.sig);
    end if;
  end loop;
end;
$$;

-- RLS policy helpers must be executable by the querying role.
grant execute on function public._can_view_billing(uuid) to authenticated;

notify pgrst, 'reload schema';
