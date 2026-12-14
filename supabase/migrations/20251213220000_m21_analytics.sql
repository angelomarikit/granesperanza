-- M21: Scoped analytics RPCs (branch + owner consolidated)

create or replace function public.my_capabilities()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct rc.capability_code order by rc.capability_code), '{}')
  from public.memberships m
  join public.role_capabilities rc on rc.role_id = m.role_id
  where m.user_id = auth.uid()
    and m.status = 'active';
$$;

create or replace function public.assert_reports_branch_access(p_branch_id uuid)
returns public.branches
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if not public.can_access_branch(p_branch_id) then
    raise exception 'branch access denied';
  end if;
  if not (
    public.has_capability('reports.branch')
    or public.has_capability('reports.owner_consolidated')
    or public.has_capability('reports.owner_profit')
  ) then
    raise exception 'capability denied: reports';
  end if;
  select * into v_branch from public.branches where id = p_branch_id;
  if not found then
    raise exception 'branch not found';
  end if;
  return v_branch;
end;
$$;

create or replace function public._period_bounds(p_from date, p_to date)
returns table (ts_from timestamptz, ts_to_exclusive timestamptz)
language sql
immutable
as $$
  select
    (p_from::timestamptz at time zone 'utc'),
    ((p_to + 1)::timestamptz at time zone 'utc');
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

create or replace function public.report_branch_kpis(
  p_branch_id uuid,
  p_from date,
  p_to date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_division text;
  v_include_payroll boolean;
  v_metrics jsonb;
  v_unavailable jsonb := '[
    {"key":"cogs_minor","reason":"Unit cost is not tracked on catalog_items."},
    {"key":"gross_profit_minor","reason":"Requires COGS; not available."}
  ]'::jsonb;
begin
  if p_to < p_from then
    raise exception 'invalid period';
  end if;

  v_branch := public.assert_reports_branch_access(p_branch_id);

  select biz.division into v_division
  from public.businesses biz where biz.id = v_branch.business_id;

  v_include_payroll := public.has_capability('reports.owner_profit');

  v_metrics := public._branch_kpi_core(p_branch_id, p_from, p_to, v_include_payroll);

  return jsonb_build_object(
    'scope', 'branch',
    'organization_id', v_branch.organization_id,
    'branch_id', v_branch.id,
    'branch_code', v_branch.code,
    'branch_name', v_branch.name,
    'division', v_division,
    'period', jsonb_build_object('from', p_from, 'to', p_to),
    'definitions', jsonb_build_object(
      'net_sales_minor', 'Posted sale totals minus refunds (sale posted_at; refund created_at).',
      'collections_minor', 'Payments recorded in period on posted sales.',
      'expenses_minor', 'Operating expenses by expense_date.',
      'payroll_net_minor', 'Approved/paid payroll runs overlapping period (owner profit capability).',
      'hotel_occupancy_rate', 'Occupied room-nights / available room-nights (excl. maintenance rooms).'
    ),
    'metrics', v_metrics,
    'unavailable', v_unavailable
  );
end;
$$;

create or replace function public.report_owner_kpis(
  p_from date,
  p_to date,
  p_include_profit boolean default false
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
  v_include_payroll boolean;
  v_branch record;
  v_branches jsonb := '[]'::jsonb;
  v_totals jsonb;
  v_row jsonb;
begin
  if p_to < p_from then
    raise exception 'invalid period';
  end if;

  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select m.organization_id into v_org_id
  from public.memberships m
  where m.user_id = auth.uid() and m.status = 'active'
  order by m.created_at
  limit 1;

  if v_org_id is null or not public.has_org_wide_access(v_org_id) then
    raise exception 'organization-wide access required';
  end if;

  if p_include_profit then
    if not public.has_capability('reports.owner_profit') then
      raise exception 'capability denied: reports.owner_profit';
    end if;
  elsif not public.has_capability('reports.owner_consolidated') then
    raise exception 'capability denied: reports.owner_consolidated';
  end if;

  v_include_payroll := p_include_profit and public.has_capability('reports.owner_profit');

  v_totals := jsonb_build_object(
    'gross_sales_minor', 0,
    'discounts_minor', 0,
    'refunds_minor', 0,
    'net_sales_minor', 0,
    'collections_minor', 0,
    'expenses_minor', 0,
    'payroll_net_minor', case when v_include_payroll then 0 else null end,
    'operating_result_minor', case when v_include_payroll then 0 else null end,
    'appointments_total', 0,
    'appointments_completed', 0,
    'reception_inquiries', 0,
    'reception_converted', 0,
    'hotel_occupied_room_nights', 0,
    'hotel_available_room_nights', 0,
    'low_stock_skus', 0,
    'repeat_customers', 0
  );

  for v_branch in
    select b.id, b.code, b.name, biz.division
    from public.branches b
    join public.businesses biz on biz.id = b.business_id
    where b.organization_id = v_org_id
    order by b.name
  loop
    v_row := public._branch_kpi_core(v_branch.id, p_from, p_to, v_include_payroll);

    v_branches := v_branches || jsonb_build_array(jsonb_build_object(
      'branch_id', v_branch.id,
      'branch_code', v_branch.code,
      'branch_name', v_branch.name,
      'division', v_branch.division,
      'metrics', v_row
    ));

    v_totals := jsonb_build_object(
      'gross_sales_minor', (v_totals->>'gross_sales_minor')::bigint + (v_row->>'gross_sales_minor')::bigint,
      'discounts_minor', (v_totals->>'discounts_minor')::bigint + (v_row->>'discounts_minor')::bigint,
      'refunds_minor', (v_totals->>'refunds_minor')::bigint + (v_row->>'refunds_minor')::bigint,
      'net_sales_minor', (v_totals->>'net_sales_minor')::bigint + (v_row->>'net_sales_minor')::bigint,
      'collections_minor', (v_totals->>'collections_minor')::bigint + (v_row->>'collections_minor')::bigint,
      'expenses_minor', (v_totals->>'expenses_minor')::bigint + (v_row->>'expenses_minor')::bigint,
      'payroll_net_minor', case
        when v_include_payroll then
          coalesce((v_totals->>'payroll_net_minor')::bigint, 0) + coalesce((v_row->>'payroll_net_minor')::bigint, 0)
        else null
      end,
      'operating_result_minor', case
        when v_include_payroll then
          coalesce((v_totals->>'operating_result_minor')::bigint, 0)
            + coalesce((v_row->>'operating_result_minor')::bigint, 0)
        else null
      end,
      'appointments_total', (v_totals->>'appointments_total')::int + (v_row->>'appointments_total')::int,
      'appointments_completed', (v_totals->>'appointments_completed')::int + (v_row->>'appointments_completed')::int,
      'reception_inquiries', (v_totals->>'reception_inquiries')::int + (v_row->>'reception_inquiries')::int,
      'reception_converted', (v_totals->>'reception_converted')::int + (v_row->>'reception_converted')::int,
      'hotel_occupied_room_nights', (v_totals->>'hotel_occupied_room_nights')::int + (v_row->>'hotel_occupied_room_nights')::int,
      'hotel_available_room_nights', (v_totals->>'hotel_available_room_nights')::int + (v_row->>'hotel_available_room_nights')::int,
      'low_stock_skus', (v_totals->>'low_stock_skus')::int + (v_row->>'low_stock_skus')::int,
      'repeat_customers', (v_totals->>'repeat_customers')::int + (v_row->>'repeat_customers')::int
    );
  end loop;

  -- org-level rates derived from totals
  v_totals := v_totals || jsonb_build_object(
    'appointment_completion_rate', case
      when (v_totals->>'appointments_total')::int > 0 then
        round(
          (v_totals->>'appointments_completed')::numeric / (v_totals->>'appointments_total')::numeric,
          4
        )
      else null
    end,
    'inquiry_conversion_rate', case
      when (v_totals->>'reception_inquiries')::int > 0 then
        round(
          (v_totals->>'reception_converted')::numeric / (v_totals->>'reception_inquiries')::numeric,
          4
        )
      else null
    end,
    'hotel_occupancy_rate', case
      when (v_totals->>'hotel_available_room_nights')::int > 0 then
        round(
          (v_totals->>'hotel_occupied_room_nights')::numeric
            / (v_totals->>'hotel_available_room_nights')::numeric,
          4
        )
      else null
    end
  );

  return jsonb_build_object(
    'scope', 'organization',
    'organization_id', v_org_id,
    'period', jsonb_build_object('from', p_from, 'to', p_to),
    'include_profit', p_include_profit,
    'totals', v_totals,
    'branches', v_branches,
    'unavailable', jsonb_build_array(
      jsonb_build_object('key', 'cogs_minor', 'reason', 'Unit cost is not tracked on catalog_items.'),
      jsonb_build_object('key', 'gross_profit_minor', 'reason', 'Requires COGS; not available.')
    )
  );
end;
$$;

revoke all on function public._branch_kpi_core(uuid, date, date, boolean) from public;
revoke all on function public._period_bounds(date, date) from public;

grant execute on function public.my_capabilities() to authenticated;
grant execute on function public.report_branch_kpis(uuid, date, date) to authenticated;
grant execute on function public.report_owner_kpis(date, date, boolean) to authenticated;