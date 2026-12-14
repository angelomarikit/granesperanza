-- M5: Branch-scoped customers and catalog (money in minor units, PHP)

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  full_name text not null,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint customers_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint customers_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create index customers_branch_id_idx on public.customers (branch_id);

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  sku text not null,
  name text not null,
  item_type text not null default 'retail_product'
    check (item_type in ('retail_product', 'service')),
  unit text not null default 'each',
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  currency text not null default 'PHP',
  is_active boolean not null default true,
  track_inventory boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, sku),
  constraint catalog_items_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint catalog_items_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create index catalog_items_branch_active_idx
  on public.catalog_items (branch_id)
  where is_active = true;