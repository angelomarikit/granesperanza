-- M1: Organization, businesses, branches (scoped hierarchy)

create extension if not exists "pgcrypto";

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  name text not null,
  slug text not null,
  division text not null check (division in ('salon_clinic', 'reception_events', 'hotel')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, slug),
  unique (id, organization_id)
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  name text not null,
  code text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, code),
  unique (id, organization_id),
  constraint branches_business_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict,
  constraint branches_organization_fkey
    foreign key (organization_id)
    references public.organizations (id)
    on delete restrict
);

comment on table public.branches is 'Operational workspace: Salon Main, Salon SM, Reception, Hotel.';

-- Seed Gran Esperanza (stable UUIDs for tests and fixtures)
insert into public.organizations (id, name, slug)
values ('11111111-1111-4111-8111-111111111111', 'Gran Esperanza', 'gran-esperanza');

insert into public.businesses (id, organization_id, name, slug, division)
values
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111111',
    'Salon & Clinic',
    'salon-clinic',
    'salon_clinic'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111111',
    'Reception & Events',
    'reception-events',
    'reception_events'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111111',
    'Hotel',
    'hotel',
    'hotel'
  );

insert into public.branches (id, organization_id, business_id, name, code)
values
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222201',
    'Salon Main',
    'salon_main'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222201',
    'Salon SM',
    'salon_sm'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222202',
    'Reception Main',
    'reception_main'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222203',
    'Hotel Main',
    'hotel_main'
  );