-- M29: POS line price overrides and discounts for checkout and folio charges.
-- Any member with module.pos.use may set a manual price; adjustments are audited.
-- Zero-value payments record fully discounted walk-in sales and distinguish them
-- from folio charges, which have no payment row.

alter table public.payments drop constraint payments_amount_minor_check;
alter table public.payments
  add constraint payments_amount_minor_check check (amount_minor >= 0);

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
  v_unit bigint;
  v_gross bigint;
  v_amount numeric;
  v_field text;
  v_value jsonb;
  v_adjusted jsonb := '[]'::jsonb;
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
      if not exists (
        select 1 from public.sales where id = v_sale_id and branch_id = p_branch_id
      ) then
        raise exception 'idempotency key already used';
      end if;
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
    if jsonb_typeof(v_line) is distinct from 'object' then
      raise exception 'invalid cart line';
    end if;

    v_qty := (v_line ->> 'quantity')::numeric;

    if v_qty is null or v_qty <= 0 then
      raise exception 'invalid line quantity';
    end if;

    foreach v_field in array array['unit_price_minor_override', 'line_discount_minor']
    loop
      v_value := v_line -> v_field;
      if v_value is not null and jsonb_typeof(v_value) <> 'null' then
        if jsonb_typeof(v_value) <> 'number' then
          raise exception '% must be a nonnegative whole number of centavos',
            case v_field when 'unit_price_minor_override' then 'manual price' else 'discount' end;
        end if;
        v_amount := (v_line ->> v_field)::numeric;
        if v_amount < 0 or v_amount <> trunc(v_amount) or v_amount > 9007199254740991 then
          raise exception '% must be a nonnegative whole number of centavos',
            case v_field when 'unit_price_minor_override' then 'manual price' else 'discount' end;
        end if;
      end if;
    end loop;

    v_line_discount := coalesce((v_line ->> 'line_discount_minor')::bigint, 0);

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

    v_unit := coalesce(
      (v_line ->> 'unit_price_minor_override')::numeric::bigint,
      v_item.unit_price_minor
    );
    v_gross := v_unit * v_qty::bigint;

    if v_line_discount > v_gross then
      raise exception 'discount exceeds line amount for %', v_item.name;
    end if;

    v_line_total := greatest(0, v_gross - v_line_discount);

    v_subtotal := v_subtotal + v_gross;
    v_discount := v_discount + v_line_discount;
    v_total := v_total + v_line_total;

    if v_unit <> v_item.unit_price_minor or v_line_discount > 0 then
      v_adjusted := v_adjusted || jsonb_build_array(jsonb_build_object(
        'catalog_item_id', v_item.id,
        'list_price_minor', v_item.unit_price_minor,
        'unit_price_minor', v_unit,
        'quantity', v_qty,
        'line_discount_minor', v_line_discount,
        'line_total_minor', v_line_total
      ));
    end if;

    insert into public.sale_lines (
      sale_id, organization_id, business_id, branch_id, catalog_item_id,
      sku_snapshot, name_snapshot, unit_price_minor, quantity,
      line_discount_minor, line_tax_minor, line_total_minor, track_inventory_snapshot
    )
    values (
      v_sale_id, v_branch.organization_id, v_branch.business_id, p_branch_id, v_item.id,
      v_item.sku, v_item.name, v_unit, v_qty,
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

  if jsonb_array_length(v_adjusted) > 0 then
    perform public.write_audit_log(
      v_branch.organization_id, p_branch_id, 'pos.sale.price_adjustment', 'sale', v_sale_id,
      jsonb_build_object(
        'lines', v_adjusted,
        'subtotal_minor', v_subtotal,
        'discount_minor', v_discount,
        'total_minor', v_total
      )
    );
  end if;

  return v_sale_id;
end;
$$;

create or replace function public.pos_charge_to_room(
  p_stay_id uuid,
  p_source_branch_id uuid,
  p_lines jsonb,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_stay public.hotel_stays;
  v_folio public.guest_folios;
  v_sale_id uuid;
  v_source_branch public.branches;
  v_division text;
  v_total bigint := 0;
begin
  select * into v_stay from public.hotel_stays where id = p_stay_id for update;
  if not found then raise exception 'stay not found'; end if;
  if v_stay.status <> 'checked_in' then raise exception 'room not checked in'; end if;

  select * into v_folio from public.guest_folios where stay_id = p_stay_id and status = 'open' for update;
  if not found then raise exception 'folio closed'; end if;

  v_source_branch := public.assert_branch_capability(p_source_branch_id, 'module.pos.use');
  if v_stay.organization_id <> v_source_branch.organization_id then
    raise exception 'stay not found in organization';
  end if;
  select division into v_division from public.businesses where id = v_source_branch.business_id;

  if p_idempotency_key is not null then
    select id into v_sale_id from public.sales where idempotency_key = p_idempotency_key;
    if v_sale_id is not null and not exists (
      select 1 from public.folio_lines fl
      join public.sales s on s.id = fl.source_sale_id
      where fl.source_sale_id = v_sale_id
        and fl.folio_id = v_folio.id
        and s.branch_id = p_source_branch_id
    ) then
      raise exception 'idempotency key already used';
    end if;
  end if;

  if v_sale_id is null then
    select public.checkout_sale(
      p_source_branch_id,
      v_stay.customer_id,
      p_lines,
      'other',
      p_idempotency_key
    ) into v_sale_id;
    delete from public.payments where sale_id = v_sale_id;
  end if;

  select total_minor into v_total from public.sales where id = v_sale_id;

  insert into public.folio_lines (
    folio_id, organization_id, business_id, branch_id, entry_type, amount_minor,
    description, business_division, source_branch_id, source_sale_id, created_by
  )
  values (
    v_folio.id, v_stay.organization_id, v_stay.business_id, v_stay.branch_id,
    'service_charge', v_total,
    format('POS charge · %s', v_source_branch.name), v_division,
    p_source_branch_id, v_sale_id, auth.uid()
  );

  return v_sale_id;
end;
$$;

revoke all on function public.checkout_sale(uuid, uuid, jsonb, text, text) from public, anon;
revoke all on function public.pos_charge_to_room(uuid, uuid, jsonb, text) from public, anon;
grant execute on function public.checkout_sale(uuid, uuid, jsonb, text, text) to authenticated;
grant execute on function public.pos_charge_to_room(uuid, uuid, jsonb, text) to authenticated;
