-- M7: Posted sales with immutable line snapshots

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  customer_id uuid references public.customers (id) on delete set null,
  status text not null default 'posted' check (status in ('posted', 'voided')),
  currency text not null default 'PHP',
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  posted_at timestamptz not null default timezone('utc', now()),
  created_by uuid references auth.users (id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default timezone('utc', now()),
  constraint sales_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint sales_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create table public.sale_lines (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  catalog_item_id uuid not null references public.catalog_items (id) on delete restrict,
  sku_snapshot text not null,
  name_snapshot text not null,
  unit_price_minor bigint not null,
  quantity numeric(14, 3) not null check (quantity > 0),
  line_discount_minor bigint not null default 0 check (line_discount_minor >= 0),
  line_tax_minor bigint not null default 0 check (line_tax_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  track_inventory_snapshot boolean not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index sale_lines_sale_id_idx on public.sale_lines (sale_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  method text not null check (method in ('cash', 'card', 'transfer', 'other')),
  amount_minor bigint not null check (amount_minor > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.sale_refunds (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete restrict,
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  reason text,
  total_refunded_minor bigint not null check (total_refunded_minor > 0),
  created_by uuid references auth.users (id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.refund_lines (
  id uuid primary key default gen_random_uuid(),
  refund_id uuid not null references public.sale_refunds (id) on delete restrict,
  sale_line_id uuid not null references public.sale_lines (id) on delete restrict,
  quantity_refunded numeric(14, 3) not null check (quantity_refunded > 0),
  amount_minor bigint not null check (amount_minor > 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index payments_sale_id_idx on public.payments (sale_id);
create index sale_refunds_sale_id_idx on public.sale_refunds (sale_id);