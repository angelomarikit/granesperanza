-- M16: Reception inquiries → quotes → reservations

create table public.event_inquiries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  customer_id uuid references public.customers (id) on delete set null,
  contact_name text not null,
  contact_email text,
  contact_phone text,
  event_date date not null,
  guest_count int not null check (guest_count > 0),
  requirements text,
  status text not null default 'inquiry'
    check (status in ('inquiry', 'quoted', 'reserved', 'cancelled', 'settled')),
  created_at timestamptz not null default timezone('utc', now()),
  constraint event_inquiries_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint event_inquiries_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create table public.event_quotes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.event_inquiries (id) on delete cascade,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  amount_minor bigint not null check (amount_minor >= 0),
  valid_until date,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.event_reservations (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null unique references public.event_inquiries (id) on delete restrict,
  quote_id uuid not null references public.event_quotes (id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  deposit_minor bigint not null default 0 check (deposit_minor >= 0),
  status text not null default 'pending_deposit'
    check (status in ('pending_deposit', 'confirmed', 'cancelled', 'settled')),
  confirmed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);