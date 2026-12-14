-- M10: Branch-scoped staff attendance

create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  staff_user_id uuid not null references auth.users (id) on delete restrict,
  work_date date not null,
  status text not null default 'present'
    check (status in ('present', 'absent', 'leave', 'half_day')),
  clock_in timestamptz,
  clock_out timestamptz,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, staff_user_id, work_date),
  constraint attendance_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint attendance_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create index attendance_records_branch_date_idx
  on public.attendance_records (branch_id, work_date desc);