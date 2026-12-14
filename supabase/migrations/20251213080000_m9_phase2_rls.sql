-- M9: RLS for Phase 2 commerce tables (default deny writes on sales/ledger via RPC)

alter table public.customers enable row level security;
alter table public.catalog_items enable row level security;
alter table public.stock_locations enable row level security;
alter table public.stock_ledger enable row level security;
alter table public.sales enable row level security;
alter table public.sale_lines enable row level security;
alter table public.payments enable row level security;
alter table public.sale_refunds enable row level security;
alter table public.refund_lines enable row level security;

grant select on public.customers to authenticated;
grant select, insert, update on public.customers to authenticated;
grant select, insert, update on public.catalog_items to authenticated;
grant select on public.stock_locations to authenticated;
grant select on public.stock_ledger to authenticated;
grant select on public.sales to authenticated;
grant select on public.sale_lines to authenticated;
grant select on public.payments to authenticated;
grant select on public.sale_refunds to authenticated;
grant select on public.refund_lines to authenticated;
grant select on public.stock_balances to authenticated;

create policy customers_select_branch on public.customers
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy customers_write_branch on public.customers
  for all to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.customers.manage')
  )
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('module.customers.manage')
  );

create policy catalog_select_branch on public.catalog_items
  for select to authenticated
  using (public.can_access_branch(branch_id) and is_active = true);

create policy catalog_manage_branch on public.catalog_items
  for all to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.catalog.manage')
  )
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('module.catalog.manage')
  );

create policy stock_locations_select_branch on public.stock_locations
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy stock_ledger_select_branch on public.stock_ledger
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy sales_select_branch on public.sales
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy sale_lines_select_branch on public.sale_lines
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy payments_select_branch on public.payments
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy sale_refunds_select_branch on public.sale_refunds
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy refund_lines_select_via_refund on public.refund_lines
  for select to authenticated
  using (
    exists (
      select 1
      from public.sale_refunds r
      where r.id = refund_lines.refund_id
        and public.can_access_branch(r.branch_id)
    )
  );

-- Active staff may read inactive catalog for admin screens via catalog_manage only
create policy catalog_select_inactive_manage on public.catalog_items
  for select to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.catalog.manage')
  );