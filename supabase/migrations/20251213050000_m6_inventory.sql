-- M6: Inventory locations and immutable stock ledger

create table public.stock_locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  code text not null,
  name text not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, code),
  constraint stock_locations_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint stock_locations_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

insert into public.stock_locations (organization_id, business_id, branch_id, code, name)
select b.organization_id, b.business_id, b.id, 'default', 'Main stock'
from public.branches b;

create table public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  location_id uuid not null references public.stock_locations (id) on delete restrict,
  catalog_item_id uuid not null references public.catalog_items (id) on delete restrict,
  quantity_delta numeric(14, 3) not null check (quantity_delta <> 0),
  movement_type text not null check (
    movement_type in (
      'receive',
      'adjustment',
      'sale',
      'sale_reversal',
      'transfer_out',
      'transfer_in'
    )
  ),
  reference_type text,
  reference_id uuid,
  notes text,
  idempotency_key text unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint stock_ledger_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict
);

create index stock_ledger_item_branch_idx
  on public.stock_ledger (branch_id, catalog_item_id);

create or replace view public.stock_balances
with (security_invoker = true)
as
select
  l.branch_id,
  l.location_id,
  l.catalog_item_id,
  sum(l.quantity_delta)::numeric(14, 3) as quantity_on_hand
from public.stock_ledger l
group by l.branch_id, l.location_id, l.catalog_item_id;

comment on view public.stock_balances is 'Derived on-hand qty per branch/location/item; source of truth is stock_ledger.';