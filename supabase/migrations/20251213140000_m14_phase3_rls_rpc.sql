-- M14: Phase 3 RLS and payroll approval RPC

alter table public.attendance_records enable row level security;
alter table public.expenses enable row level security;
alter table public.payroll_runs enable row level security;
alter table public.payroll_lines enable row level security;
alter table public.audit_log enable row level security;

grant select, insert, update, delete on public.attendance_records to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
grant select, insert, update, delete on public.payroll_runs to authenticated;
grant select, insert, update, delete on public.payroll_lines to authenticated;
grant select on public.audit_log to authenticated;

create policy attendance_select_branch on public.attendance_records
  for select to authenticated
  using (public.can_access_branch(branch_id));

create policy attendance_manage_branch on public.attendance_records
  for all to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.attendance.manage')
  )
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('module.attendance.manage')
  );

create policy expenses_select_branch on public.expenses
  for select to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  );

create policy expenses_manage_branch on public.expenses
  for all to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  )
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('module.expenses.manage')
  );

create policy payroll_runs_select on public.payroll_runs
  for select to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('payroll.view')
  );

create policy payroll_runs_draft_write on public.payroll_runs
  for insert to authenticated
  with check (
    public.can_access_branch(branch_id)
    and public.has_capability('payroll.view')
    and status = 'draft'
  );

create policy payroll_runs_draft_update on public.payroll_runs
  for update to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('payroll.view')
    and status = 'draft'
  )
  with check (
    public.can_access_branch(branch_id)
    and status = 'draft'
  );

create policy payroll_lines_select on public.payroll_lines
  for select to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('payroll.view')
  );

create policy payroll_lines_draft_write on public.payroll_lines
  for all to authenticated
  using (
    public.can_access_branch(branch_id)
    and public.has_capability('payroll.view')
    and exists (
      select 1 from public.payroll_runs r
      where r.id = payroll_lines.payroll_run_id and r.status = 'draft'
    )
  )
  with check (
    public.can_access_branch(branch_id)
    and exists (
      select 1 from public.payroll_runs r
      where r.id = payroll_lines.payroll_run_id and r.status = 'draft'
    )
  );

create policy audit_log_select_owner on public.audit_log
  for select to authenticated
  using (
    public.has_org_wide_access(organization_id)
    or (
      branch_id is not null
      and public.can_access_branch(branch_id)
      and public.has_capability('admin.staff.manage')
    )
  );

create or replace function public.approve_payroll_run(p_run_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_run public.payroll_runs;
begin
  select * into v_run from public.payroll_runs where id = p_run_id for update;
  if not found then
    raise exception 'payroll run not found';
  end if;

  perform public.assert_branch_capability(v_run.branch_id, 'payroll.approve');

  if v_run.status <> 'draft' then
    raise exception 'only draft runs can be approved';
  end if;

  if not exists (select 1 from public.payroll_lines where payroll_run_id = p_run_id) then
    raise exception 'payroll run has no lines';
  end if;

  update public.payroll_runs
  set status = 'approved',
      approved_at = timezone('utc', now()),
      approved_by = auth.uid()
  where id = p_run_id;

  perform public.write_audit_log(
    v_run.organization_id,
    v_run.branch_id,
    'payroll.run.approved',
    'payroll_run',
    p_run_id,
    jsonb_build_object('period_start', v_run.period_start, 'period_end', v_run.period_end)
  );

  return p_run_id;
end;
$$;

grant execute on function public.approve_payroll_run(uuid) to authenticated;