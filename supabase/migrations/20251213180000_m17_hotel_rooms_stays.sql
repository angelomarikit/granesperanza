-- M17: Hotel room inventory and stays (no overlapping confirmed stays)

create table public.room_types (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  name text not null,
  base_rate_minor bigint not null check (base_rate_minor >= 0),
  max_guests int not null default 2 check (max_guests > 0),
  created_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, name),
  constraint room_types_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict,
  constraint room_types_business_scope_fkey
    foreign key (business_id, organization_id)
    references public.businesses (id, organization_id)
    on delete restrict
);

create table public.hotel_rooms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  room_type_id uuid not null references public.room_types (id) on delete restrict,
  room_number text not null,
  status text not null default 'available'
    check (status in ('available', 'occupied', 'maintenance', 'out_of_service')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (branch_id, room_number),
  constraint hotel_rooms_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict
);

create table public.hotel_stays (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  room_id uuid not null references public.hotel_rooms (id) on delete restrict,
  customer_id uuid references public.customers (id) on delete set null,
  guest_name text not null,
  check_in date not null,
  check_out date not null,
  status text not null default 'inquiry'
    check (status in ('inquiry', 'confirmed', 'checked_in', 'checked_out', 'cancelled')),
  deposit_minor bigint not null default 0 check (deposit_minor >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  check (check_out > check_in),
  constraint hotel_stays_branch_scope_fkey
    foreign key (branch_id, organization_id)
    references public.branches (id, organization_id)
    on delete restrict
);

alter table public.hotel_stays
  add constraint hotel_stays_room_no_overlap
  exclude using gist (
    room_id with =,
    daterange(check_in, check_out, '[)') with &&
  )
  where (status in ('confirmed', 'checked_in'));

create table public.housekeeping_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id uuid not null,
  branch_id uuid not null,
  room_id uuid not null references public.hotel_rooms (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'done')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz
);