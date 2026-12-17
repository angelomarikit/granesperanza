-- M23: Services from POS sync to public salon booking

alter table public.catalog_items
  add column if not exists bookable_online boolean not null default true;

comment on column public.catalog_items.bookable_online is
  'When true, service is listed on public salon booking for this branch.';

create or replace function public.public_list_services(p_branch_code text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'sku', c.sku,
    'unit_price_minor', c.unit_price_minor,
    'duration_minutes', c.duration_minutes
  ) order by c.name), '[]'::jsonb)
  from public.catalog_items c
  join public.branches b on b.id = c.branch_id
  where b.code = p_branch_code
    and c.is_active = true
    and c.item_type = 'service'
    and c.bookable_online = true;
$$;

create or replace function public.create_branch_service(
  p_branch_id uuid,
  p_name text,
  p_unit_price_minor bigint,
  p_sku text default null,
  p_duration_minutes int default 60,
  p_bookable_online boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_sku text;
  v_id uuid;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.pos.use');

  if p_name is null or length(trim(p_name)) < 2 then
    raise exception 'service name required';
  end if;
  if p_unit_price_minor is null or p_unit_price_minor < 0 then
    raise exception 'invalid price';
  end if;
  if p_duration_minutes is null or p_duration_minutes <= 0 then
    raise exception 'invalid duration';
  end if;

  v_sku := coalesce(
    nullif(upper(trim(p_sku)), ''),
    'SRV-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  );

  insert into public.catalog_items (
    organization_id,
    business_id,
    branch_id,
    sku,
    name,
    item_type,
    unit_price_minor,
    track_inventory,
    duration_minutes,
    bookable_online
  )
  values (
    v_branch.organization_id,
    v_branch.business_id,
    p_branch_id,
    v_sku,
    trim(p_name),
    'service',
    p_unit_price_minor,
    false,
    p_duration_minutes,
    coalesce(p_bookable_online, true)
  )
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.create_branch_service(uuid, text, bigint, text, int, boolean) to authenticated;