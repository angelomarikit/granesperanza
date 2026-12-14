-- M12: Payroll run snapshots (inputs frozen at line level; no statutory auto-calc)

create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  period_start date not null,
  period_end date not null,
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'paid')),
  notes text,
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  check (period_end >= period_start),
  constraint payroll_runs_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint payroll_runs_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create table public.payroll_lines (
  id uuid primary key default gen_random_uuid(),
  payroll_run_id uuid not null references public.payroll_runs (id) on delete cascade,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  staff_user_id uuid not null references auth.users (id) on delete restrict,
  gross_minor bigint not null check (gross_minor >= 0),
  deductions_minor bigint not null default 0 check (deductions_minor >= 0),
  net_minor bigint not null check (net_minor >= 0),
  adjustment_notes text,
  created_at timestamptz not null default timezone('utc', now())
);

create index payroll_runs_branch_idx on public.payroll_runs (branch_id, period_start desc);
create index payroll_lines_run_idx on public.payroll_lines (payroll_run_id);