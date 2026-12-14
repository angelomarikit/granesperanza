-- M8: Atomic checkout, stock receive, refunds (server-enforced)

create or replace function public.assert_branch_capability(
  p_branch_id uuid,
  p_capability text
)
returns public.branches
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if not public.can_access_branch(p_branch_id) then
    raise exception 'branch access denied';
  end if;
  if not public.has_capability(p_capability) then
    raise exception 'capability denied: %', p_capability;
  end if;
  select * into v_branch from public.branches where id = p_branch_id;
  if not found then
    raise exception 'branch not found';
  end if;
  return v_branch;
end;
$$;

create or replace function public.default_stock_location_id(p_branch_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.stock_locations
  where branch_id = p_branch_id and code = 'default'
  limit 1;
$$;

create or replace function public.item_quantity_on_hand(
  p_branch_id uuid,
  p_catalog_item_id uuid,
  p_location_id uuid
)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select sum(quantity_delta)
      from public.stock_ledger
      where branch_id = p_branch_id
        and catalog_item_id = p_catalog_item_id
        and location_id = p_location_id
    ),
    0
  );
$$;

create or replace function public.receive_stock(
  p_branch_id uuid,
  p_catalog_item_id uuid,
  p_quantity numeric,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_item public.catalog_items;
  v_location_id uuid;
  v_ledger_id uuid;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.inventory.manage');
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'quantity must be positive';
  end if;

  select * into v_item
  from public.catalog_items
  where id = p_catalog_item_id and branch_id = p_branch_id and is_active = true;

  if not found then
    raise exception 'catalog item not found in branch';
  end if;
  if not v_item.track_inventory then
    raise exception 'item does not track inventory';
  end if;

  v_location_id := public.default_stock_location_id(p_branch_id);

  insert into public.stock_ledger (
    organization_id, business_id, branch_id, location_id, catalog_item_id,
    quantity_delta, movement_type, notes, created_by
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, v_location_id, p_catalog_item_id,
    p_quantity, 'receive', p_notes, auth.uid()
  )
  returning id into v_ledger_id;

  return v_ledger_id;
end;
$$;

create or replace function public.checkout_sale(
  p_branch_id uuid,
  p_customer_id uuid,
  p_lines jsonb,
  p_payment_method text,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch public.branches;
  v_sale_id uuid;
  v_location_id uuid;
  v_line jsonb;
  v_item public.catalog_items;
  v_qty numeric;
  v_line_discount bigint;
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_tax bigint := 0;
  v_total bigint := 0;
  v_line_total bigint;
  v_on_hand numeric;
begin
  v_branch := public.assert_branch_capability(p_branch_id, 'module.pos.use');

  if p_idempotency_key is not null then
    select id into v_sale_id from public.sales where idempotency_key = p_idempotency_key;
    if found then
      return v_sale_id;
    end if;
  end if;

  if p_lines is null or jsonb_array_length(p_lines) = 0 then
    raise exception 'cart is empty';
  end if;

  if p_payment_method not in ('cash', 'card', 'transfer', 'other') then
    raise exception 'invalid payment method';
  end if;

  if p_customer_id is not null then
    if not exists (
      select 1 from public.customers c
      where c.id = p_customer_id and c.branch_id = p_branch_id
    ) then
      raise exception 'customer not found in branch';
    end if;
  end if;

  v_location_id := public.default_stock_location_id(p_branch_id);

  insert into public.sales (
    organization_id, business_id, branch_id, customer_id,
    subtotal_minor, discount_minor, tax_minor, total_minor,
    created_by, idempotency_key
  )
  values (
    v_branch.organization_id, v_branch.business_id, p_branch_id, p_customer_id,
    0, 0, 0, 0, auth.uid(), p_idempotency_key
  )
  returning id into v_sale_id;

  for v_line in select * from jsonb_array_elements(p_lines)
  loop
    v_qty := (v_line ->> 'quantity')::numeric;
    v_line_discount := coalesce((v_line ->> 'line_discount_minor')::bigint, 0);

    if v_qty is null or v_qty <= 0 then
      raise exception 'invalid line quantity';
    end if;

    select * into v_item
    from public.catalog_items
    where id = (v_line ->> 'catalog_item_id')::uuid
      and branch_id = p_branch_id
      and is_active = true
    for update;

    if not found then
      raise exception 'catalog item not available';
    end if;

    perform pg_advisory_xact_lock(hashtext(p_branch_id::text || ':' || v_item.id::text));

    v_line_total := greatest(
      0,
      (v_item.unit_price_minor * v_qty::bigint) - v_line_discount
    );

    v_subtotal := v_subtotal + (v_item.unit_price_minor * v_qty::bigint);
    v_discount := v_discount + v_line_discount;
    v_total := v_total + v_line_total;

    insert into public.sale_lines (
      sale_id, organization_id, business_id, branch_id, catalog_item_id,
      sku_snapshot, name_snapshot, unit_price_minor, quantity,
      line_discount_minor, line_tax_minor, line_total_minor, track_inventory_snapshot
    )
    values (
      v_sale_id, v_branch.organization_id, v_branch.business_id, p_branch_id, v_item.id,
      v_item.sku, v_item.name, v_item.unit_price_minor, v_qty,
      v_line_discount, 0, v_line_total, v_item.track_inventory
    );

    if v_item.track_inventory then
      v_on_hand := public.item_quantity_on_hand(p_branch_id, v_item.id, v_location_id);
      if v_on_hand < v_qty then
        raise exception 'insufficient stock for %', v_item.sku;
      end if;

      insert into public.stock_ledger (
        organization_id, business_id, branch_id, location_id, catalog_item_id,
        quantity_delta, movement_type, reference_type, reference_id, created_by
      )
      values (
        v_branch.organization_id, v_branch.business_id, p_branch_id, v_location_id, v_item.id,
        -v_qty, 'sale', 'sale', v_sale_id, auth.uid()
      );
    end if;
  end loop;

  update public.sales
  set subtotal_minor = v_subtotal,
      discount_minor = v_discount,
      tax_minor = v_tax,
      total_minor = v_total
  where id = v_sale_id;

  insert into public.payments (
    sale_id, organization_id, business_id, branch_id, method, amount_minor
  )
  values (
    v_sale_id, v_branch.organization_id, v_branch.business_id, p_branch_id,
    p_payment_method, v_total
  );

  return v_sale_id;
end;
$$;

create or replace function public.post_sale_refund(
  p_sale_id uuid,
  p_lines jsonb,
  p_reason text default null,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale public.sales;
  v_refund_id uuid;
  v_line jsonb;
  v_sale_line public.sale_lines;
  v_qty numeric;
  v_refund_amount bigint := 0;
  v_location_id uuid;
begin
  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'sale not found';
  end if;

  perform public.assert_branch_capability(v_sale.branch_id, 'module.pos.use');

  if p_idempotency_key is not null then
    select id into v_refund_id from public.sale_refunds where idempotency_key = p_idempotency_key;
    if found then
      return v_refund_id;
    end if;
  end if;

  v_location_id := public.default_stock_location_id(v_sale.branch_id);

  insert into public.sale_refunds (
    sale_id, organization_id, business_id, branch_id, reason,
    total_refunded_minor, created_by, idempotency_key
  )
  values (
    p_sale_id, v_sale.organization_id, v_sale.business_id, v_sale.branch_id, p_reason,
    0, auth.uid(), p_idempotency_key
  )
  returning id into v_refund_id;

  for v_line in select * from jsonb_array_elements(p_lines)
  loop
    v_qty := (v_line ->> 'quantity')::numeric;
    select * into v_sale_line
    from public.sale_lines
    where id = (v_line ->> 'sale_line_id')::uuid and sale_id = p_sale_id;

    if not found then
      raise exception 'sale line not found';
    end if;

    if v_qty is null or v_qty <= 0 or v_qty > v_sale_line.quantity then
      raise exception 'invalid refund quantity';
    end if;

    v_refund_amount := v_refund_amount + round(
      (v_sale_line.line_total_minor::numeric / v_sale_line.quantity) * v_qty
    )::bigint;

    insert into public.refund_lines (refund_id, sale_line_id, quantity_refunded, amount_minor)
    values (v_refund_id, v_sale_line.id, v_qty, round(
      (v_sale_line.line_total_minor::numeric / v_sale_line.quantity) * v_qty
    )::bigint);

    if v_sale_line.track_inventory_snapshot then
      insert into public.stock_ledger (
        organization_id, business_id, branch_id, location_id, catalog_item_id,
        quantity_delta, movement_type, reference_type, reference_id, created_by
      )
      values (
        v_sale.organization_id, v_sale.business_id, v_sale.branch_id, v_location_id,
        v_sale_line.catalog_item_id, v_qty, 'sale_reversal', 'sale_refund', v_refund_id,
        auth.uid()
      );
    end if;
  end loop;

  update public.sale_refunds
  set total_refunded_minor = v_refund_amount
  where id = v_refund_id;

  return v_refund_id;
end;
$$;

grant execute on function public.receive_stock(uuid, uuid, numeric, text) to authenticated;
grant execute on function public.checkout_sale(uuid, uuid, jsonb, text, text) to authenticated;
grant execute on function public.post_sale_refund(uuid, jsonb, text, text) to authenticated;