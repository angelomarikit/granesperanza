-- M15: Salon appointments, completions, commissions

create extension if not exists btree_gist;

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  catalog_item_id uuid not null references public.catalog_items (id) on delete restrict,
  staff_user_id uuid not null references auth.users (id) on delete restrict,
  customer_id uuid references public.customers (id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'scheduled'
    check (status in ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  check (end_at > start_at),
  constraint appointments_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint appointments_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

alter table public.appointments
  add constraint appointments_staff_no_overlap
  exclude using gist (
    staff_user_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status in ('scheduled', 'completed'));

create index appointments_branch_start_idx on public.appointments (branch_id, start_at);

create table public.service_completions (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  sale_id uuid references public.sales (id) on delete set null,
  completed_at timestamptz not null default timezone('utc', now()),
  completed_by uuid references auth.users (id) on delete set null
);

create table public.commission_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  staff_user_id uuid not null references auth.users (id) on delete restrict,
  service_completion_id uuid references public.service_completions (id) on delete set null,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null default 'PHP',
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);