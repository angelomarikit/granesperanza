-- M2–M3: Profiles, roles, capabilities, memberships

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete restrict,
  display_name text,
  email text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  is_system boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.capabilities (
  code text primary key,
  description text not null
);

create table public.role_capabilities (
  role_id uuid not null references public.roles (id) on delete cascade,
  capability_code text not null references public.capabilities (code) on delete cascade,
  primary key (role_id, capability_code)
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete restrict,
  business_id uuid not null,
  branch_id uuid not null,
  role_id uuid not null references public.roles (id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'suspended', 'invited')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, branch_id),
  constraint memberships_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint memberships_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create index memberships_user_id_idx on public.memberships (user_id);
create index memberships_branch_id_idx on public.memberships (branch_id);

-- System roles (permission.PNG matrix)
insert into public.roles (id, code, name)
values
  ('44444444-4444-4444-8444-444444444401', 'owner', 'Owner / Super Admin'),
  ('44444444-4444-4444-8444-444444444402', 'salon_general_manager', 'Salon General Manager'),
  ('44444444-4444-4444-8444-444444444403', 'branch_staff', 'Branch Staff'),
  ('44444444-4444-4444-8444-444444444404', 'branch_manager', 'Branch Manager'),
  ('44444444-4444-4444-8444-444444444405', 'cashier', 'Cashier'),
  ('44444444-4444-4444-8444-444444444406', 'customer', 'Customer');

insert into public.capabilities (code, description)
values
  ('module.dashboard.view', 'View branch or scoped dashboard'),
  ('module.pos.use', 'Use point of sale'),
  ('module.catalog.manage', 'Manage products and services'),
  ('module.inventory.manage', 'Manage inventory and stock movements'),
  ('module.customers.manage', 'View and edit customer records'),
  ('module.calendar.manage', 'Manage calendars and appointments'),
  ('module.expenses.manage', 'Record operating expenses'),
  ('module.attendance.manage', 'Manage attendance'),
  ('payroll.view', 'View payroll data'),
  ('payroll.approve', 'Approve payroll runs'),
  ('reports.branch', 'View branch-level reports'),
  ('reports.owner_consolidated', 'View organization-wide consolidated reports'),
  ('reports.owner_profit', 'View owner profit reports'),
  ('admin.branches.manage', 'Manage branches and business settings'),
  ('admin.staff.manage', 'Manage staff memberships and access'),
  ('clinical.notes.view', 'View clinical or sensitive notes');

-- Owner: all capabilities
insert into public.role_capabilities (role_id, capability_code)
select '44444444-4444-4444-8444-444444444401', code from public.capabilities;

-- Salon GM
insert into public.role_capabilities (role_id, capability_code)
select '44444444-4444-4444-8444-444444444402', code
from public.capabilities
where code in (
  'module.dashboard.view',
  'module.pos.use',
  'module.catalog.manage',
  'module.inventory.manage',
  'module.customers.manage',
  'module.calendar.manage',
  'module.expenses.manage',
  'module.attendance.manage',
  'reports.branch',
  'admin.staff.manage'
);

-- Branch manager / staff / cashier defaults (branch-scoped operations)
insert into public.role_capabilities (role_id, capability_code)
select r.id, c.code
from public.roles r
cross join public.capabilities c
where r.code in ('branch_manager', 'branch_staff', 'cashier')
  and c.code in (
    'module.dashboard.view',
    'module.pos.use',
    'module.customers.manage',
    'module.calendar.manage'
  );

-- Auth bootstrap: profile on signup (organization assigned separately for staff invites)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, organization_id, email, display_name)
  values (
    new.id,
    '11111111-1111-4111-8111-111111111111',
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Without explicit membership, new users have no branch access (default deny via RLS).