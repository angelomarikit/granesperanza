-- M25: POS expense recording for cashiers + org expense feed for owner admin

insert into public.capabilities (code, description)
values ('module.expenses.record', 'Record branch operating expenses from POS')
on conflict (code) do nothing;

insert into public.role_capabilities (role_id, capability_code)
select r.id, 'module.expenses.record'
from public.roles r
where r.code in ('cashier', 'branch_staff', 'branch_manager')
on conflict do nothing;

drop policy if exists expenses_select_branch on public.expenses;
drop policy if exists expenses_manage_branch on public.expenses;

create policy expenses_select_branch on public.expenses
  for select to authenticated
  using (
    public.can_access_branch(branch_id)
    and (
      public.has_capability('module.expenses.manage')
      or public.has_capability('module.expenses.record')
    )
  );

create policy expenses_insert_branch on public.expenses
  for insert to authenticated
  with check (
    public.can_access_branch(branch_id)
    and (
      public.has_capability('module.expenses.manage')
      or public.has_capability('module.expenses.record')
    )
  );

create policy expenses_update_branch on public.expenses
  for update to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  )
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  );

create policy expenses_delete_branch on public.expenses
  for delete to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  );

create or replace function public.list_org_recent_expenses(p_limit int default 30)
returns table (
  id uuid,
  branch_id uuid,
  branch_name text,
  category text,
  description text,
  amount_minor bigint,
  expense_date date,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    e.id,
    e.branch_id,
    b.name as branch_name,
    e.category,
    e.description,
    e.amount_minor,
    e.expense_date,
    e.created_at
  from public.expenses e
  inner join public.branches b on b.id = e.branch_id
  where public.has_capability('reports.owner_consolidated')
  order by e.created_at desc
  limit greatest(1, least(p_limit, 100));
$$;

grant execute on function public.list_org_recent_expenses(int) to authenticated;