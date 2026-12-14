-- M11: Branch operating expenses (minor units)

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  category text not null,
  description text not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'PHP',
  expense_date date not null default (timezone('utc', now()))::date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint expenses_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint expenses_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create index expenses_branch_date_idx on public.expenses (branch_id, expense_date desc);