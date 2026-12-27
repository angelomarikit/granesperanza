-- Self-contained POS pricing test. All fixtures and sales are rolled back.
begin;

create temporary table pricing_test_context (key text primary key, value text) on commit drop;
grant all on pricing_test_context to authenticated;

create function pg_temp.ctx(p_key text) returns text language sql as $$
  select value from pg_temp.pricing_test_context where key = p_key
$$;

create function pg_temp.check(p_condition boolean, p_message text) returns void language plpgsql as $$
begin
  if p_condition is distinct from true then
    raise exception 'assertion failed: %', p_message;
  end if;
end;
$$;

create function pg_temp.expect_error(p_sql text, p_pattern text) returns void language plpgsql as $$
declare
  v_failed boolean := false;
begin
  begin
    execute p_sql;
  exception when others then
    v_failed := true;
    if sqlerrm not ilike p_pattern then
      raise exception 'expected error like %, got %', p_pattern, sqlerrm;
    end if;
  end;
  if not v_failed then
    raise exception 'expected error for: %', p_sql;
  end if;
end;
$$;

create function pg_temp.as_user(p_key text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(pg_temp.ctx(p_key), ''), true);
  perform set_config(
    'request.jwt.claims',
    case when p_key is null then '{}'::jsonb
         else jsonb_build_object('sub', pg_temp.ctx(p_key), 'role', 'authenticated') end::text,
    true
  );
end;
$$;

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_hotel uuid := gen_random_uuid();
  v_salon uuid := gen_random_uuid();
  v_customer uuid := gen_random_uuid();
  v_hotel_branch uuid := '33333333-3333-4333-8333-333333333304';
  v_salon_branch uuid := '33333333-3333-4333-8333-333333333301';
  v_item uuid;
  v_product uuid;
  v_salon_item uuid;
  v_room uuid;
  v_stay uuid;
  v_type uuid;
begin
  insert into auth.users(id, email) values
    (v_owner, v_owner::text || '@example.test'),
    (v_hotel, v_hotel::text || '@example.test'),
    (v_salon, v_salon::text || '@example.test'),
    (v_customer, v_customer::text || '@example.test');

  insert into public.memberships(user_id, organization_id, business_id, branch_id, role_id)
  select u.uid, b.organization_id, b.business_id, b.id, r.id
  from (values
    (v_owner, v_salon_branch, 'owner'),
    (v_hotel, v_hotel_branch, 'cashier'),
    (v_salon, v_salon_branch, 'cashier'),
    (v_customer, v_hotel_branch, 'customer')
  ) u(uid, branch, role)
  join public.branches b on b.id = u.branch
  join public.roles r on r.code = u.role;

  insert into public.catalog_items(organization_id, business_id, branch_id, sku, name, item_type, unit_price_minor, track_inventory)
  select organization_id, business_id, id, 'M29-' || gen_random_uuid(), 'M29 service', 'service', 50000, false
  from public.branches where id = v_hotel_branch returning id into v_item;

  insert into public.catalog_items(organization_id, business_id, branch_id, sku, name, item_type, unit_price_minor, track_inventory)
  select organization_id, business_id, id, 'M29-' || gen_random_uuid(), 'M29 product', 'retail_product', 12550, true
  from public.branches where id = v_hotel_branch returning id into v_product;

  insert into public.catalog_items(organization_id, business_id, branch_id, sku, name, item_type, unit_price_minor, track_inventory)
  select organization_id, business_id, id, 'M29-' || gen_random_uuid(), 'M29 salon service', 'service', 30000, false
  from public.branches where id = v_salon_branch returning id into v_salon_item;

  insert into public.stock_ledger(organization_id, business_id, branch_id, location_id, catalog_item_id, quantity_delta, movement_type)
  select organization_id, business_id, branch_id, public.default_stock_location_id(branch_id), id, 5, 'receive'
  from public.catalog_items where id = v_product;

  select id into v_type from public.room_types where branch_id = v_hotel_branch limit 1;
  insert into public.hotel_rooms(organization_id, business_id, branch_id, room_type_id, room_number)
  select organization_id, business_id, id, v_type, 'M29-' || gen_random_uuid()
  from public.branches where id = v_hotel_branch returning id into v_room;

  insert into pg_temp.pricing_test_context values
    ('owner', v_owner), ('hotel', v_hotel), ('salon', v_salon), ('customer', v_customer),
    ('hotel_branch', v_hotel_branch), ('salon_branch', v_salon_branch),
    ('item', v_item), ('product', v_product), ('salon_item', v_salon_item);

  perform pg_temp.as_user('owner');
  v_stay := public.hotel_create_reservation(
    v_hotel_branch, v_room, 'M29 test guest', current_date, current_date + 1, 1, 0,
    p_check_in_now => true
  );
  insert into pg_temp.pricing_test_context values ('stay', v_stay);
end;
$$;

set local role authenticated;

do $$
declare
  b uuid := pg_temp.ctx('hotel_branch')::uuid;
  item uuid := pg_temp.ctx('item')::uuid;
  product uuid := pg_temp.ctx('product')::uuid;
  stay uuid := pg_temp.ctx('stay')::uuid;
  sale uuid;
  repeated uuid;
  folio_sale uuid;
  zero_sale uuid;
  v jsonb;
  bad jsonb;
  before_count bigint;
  key text := 'm29-' || gen_random_uuid();
begin
  perform pg_temp.as_user('hotel');

  sale := public.checkout_sale(b, null,
    jsonb_build_array(jsonb_build_object('catalog_item_id', item, 'quantity', 1)), 'cash');
  perform pg_temp.check(
    (select total_minor = 50000 and discount_minor = 0 from public.sales where id = sale),
    'legacy line uses catalog price');

  sale := public.checkout_sale(b, null,
    jsonb_build_array(jsonb_build_object(
      'catalog_item_id', item, 'quantity', 1,
      'unit_price_minor_override', null, 'line_discount_minor', null)), 'card');
  perform pg_temp.check(
    (select total_minor = 50000 from public.sales where id = sale),
    'null pricing fields use defaults');

  v := jsonb_build_array(
    jsonb_build_object('catalog_item_id', item, 'quantity', 2,
      'unit_price_minor_override', 60025, 'line_discount_minor', 1050),
    jsonb_build_object('catalog_item_id', product, 'quantity', 1,
      'line_discount_minor', 550)
  );
  sale := public.checkout_sale(b, null, v, 'cash', key);
  repeated := public.checkout_sale(b, null, v, 'cash', key);
  perform pg_temp.check(sale = repeated, 'retry returns the original sale');
  perform pg_temp.check(
    (select subtotal_minor = 132600 and discount_minor = 1600 and total_minor = 131000
       from public.sales where id = sale),
    'walk-in totals use overrides and discounts');
  perform pg_temp.check(
    (select unit_price_minor = 60025 and line_discount_minor = 1050 and line_total_minor = 119000
       from public.sale_lines where sale_id = sale and catalog_item_id = item),
    'sale line stores the charged price');
  perform pg_temp.check(
    (select unit_price_minor = 50000 from public.catalog_items where id = item),
    'catalog price remains unchanged');
  perform pg_temp.check(
    (select count(*) = 1 and sum(amount_minor) = 131000 from public.payments where sale_id = sale),
    'walk-in payment matches total');

  folio_sale := public.pos_charge_to_room(stay, b, v, 'm29-' || gen_random_uuid());
  perform pg_temp.check(
    (select amount_minor = 131000 from public.folio_lines where source_sale_id = folio_sale),
    'folio receives adjusted total');
  perform pg_temp.check(
    not exists (select 1 from public.payments where sale_id = folio_sale),
    'folio charge has no immediate payment');

  zero_sale := public.checkout_sale(b, null,
    jsonb_build_array(jsonb_build_object('catalog_item_id', item, 'quantity', 1,
      'unit_price_minor_override', 0)), 'card');
  perform pg_temp.check(
    (select s.total_minor = 0 and p.amount_minor = 0 and p.method = 'card'
       from public.sales s join public.payments p on p.sale_id = s.id where s.id = zero_sale),
    'zero-price walk-in retains its payment method');

  zero_sale := public.pos_charge_to_room(stay, b,
    jsonb_build_array(jsonb_build_object('catalog_item_id', item, 'quantity', 1,
      'line_discount_minor', 50000)));
  perform pg_temp.check(
    (select amount_minor = 0 from public.folio_lines where source_sale_id = zero_sale),
    'fully discounted line can be posted to folio');

  select count(*) into before_count from public.sales where branch_id = b;

  for bad in select value from jsonb_array_elements('[
    {"unit_price_minor_override": -1},
    {"unit_price_minor_override": -0.4},
    {"unit_price_minor_override": 1.5},
    {"unit_price_minor_override": "100"},
    {"unit_price_minor_override": true},
    {"unit_price_minor_override": 99999999999999999999},
    {"line_discount_minor": -1},
    {"line_discount_minor": 0.5},
    {"line_discount_minor": ""},
    {"line_discount_minor": 50001}
  ]'::jsonb)
  loop
    v := jsonb_build_array(
      jsonb_build_object('catalog_item_id', product, 'quantity', 1),
      jsonb_build_object('catalog_item_id', item, 'quantity', 1) || bad
    );
    perform pg_temp.expect_error(
      format('select public.checkout_sale(%L, null, %L::jsonb, %L)', b, v, 'cash'),
      case when bad = '{"line_discount_minor": 50001}'::jsonb
           then 'discount exceeds line amount%'
           else '%nonnegative whole number of centavos' end);
    perform pg_temp.expect_error(
      format('select public.pos_charge_to_room(%L, %L, %L::jsonb)', stay, b, v),
      case when bad = '{"line_discount_minor": 50001}'::jsonb
           then 'discount exceeds line amount%'
           else '%nonnegative whole number of centavos' end);
  end loop;

  perform pg_temp.check(
    (select count(*) from public.sales where branch_id = b) = before_count,
    'invalid sales are rolled back');

  -- Salon cashier may still charge its own items to a hotel folio.
  perform pg_temp.as_user('salon');
  v := jsonb_build_array(jsonb_build_object(
    'catalog_item_id', pg_temp.ctx('salon_item'), 'quantity', 1,
    'unit_price_minor_override', 25000, 'line_discount_minor', 500));
  folio_sale := public.pos_charge_to_room(stay, pg_temp.ctx('salon_branch')::uuid, v);
  perform pg_temp.check(
    (select total_minor = 24500 and discount_minor = 500 from public.sales where id = folio_sale),
    'salon charge to room uses adjusted pricing');

  perform pg_temp.expect_error(
    format('select public.checkout_sale(%L, null, %L::jsonb, %L)', b, v, 'cash'),
    'branch access denied');
  perform pg_temp.expect_error(
    format('select public.pos_charge_to_room(%L, %L, %L::jsonb)', stay, b, v),
    'branch access denied');
  perform pg_temp.expect_error(
    format('select public.checkout_sale(%L, null, %L::jsonb, %L)', b,
      jsonb_build_array(jsonb_build_object('catalog_item_id', item, 'quantity', 1)), 'cash'),
    'branch access denied');
  perform pg_temp.expect_error(
    format('select public.checkout_sale(%L, null, %L::jsonb, %L)',
      pg_temp.ctx('salon_branch'),
      jsonb_build_array(jsonb_build_object('catalog_item_id', item, 'quantity', 1,
        'unit_price_minor_override', 1)), 'cash'),
    'catalog item not available');
  perform pg_temp.expect_error(
    format('select public.checkout_sale(%L, null, %L::jsonb, %L, %L)',
      pg_temp.ctx('salon_branch'), v, 'cash', key),
    'idempotency key already used');
  perform pg_temp.expect_error(
    format('select public.pos_charge_to_room(%L, %L, %L::jsonb, %L)',
      stay, pg_temp.ctx('salon_branch'), v, key),
    'idempotency key already used');

  perform pg_temp.as_user('customer');
  perform pg_temp.expect_error(
    format('select public.checkout_sale(%L, null, %L::jsonb, %L)', b, v, 'cash'),
    'capability denied%');
  perform pg_temp.expect_error(
    format('select public.pos_charge_to_room(%L, %L, %L::jsonb)', stay, b, v),
    'capability denied%');

  insert into pg_temp.pricing_test_context values ('sale', sale), ('folio_sale', folio_sale);
end;
$$;

reset role;

do $$
declare
  b uuid := pg_temp.ctx('hotel_branch')::uuid;
  d date := (timezone('utc', now()))::date;
  report jsonb;
begin
  perform pg_temp.check(
    (select sum(quantity_delta) = 3 from public.stock_ledger
      where catalog_item_id = pg_temp.ctx('product')::uuid),
    'only successful sales deduct inventory');
  perform pg_temp.check(
    (select count(*) = 1 from public.audit_log
      where action = 'pos.sale.price_adjustment'
        and entity_id = pg_temp.ctx('sale')::uuid
        and actor_user_id = pg_temp.ctx('hotel')::uuid
        and (metadata -> 'lines' -> 0 ->> 'list_price_minor')::bigint = 50000),
    'price adjustment is audited with original list price');

  perform pg_temp.as_user('owner');
  report := public.report_branch_kpis(b, d, d) -> 'metrics';
  perform pg_temp.check(
    (report ->> 'discounts_minor')::bigint =
      (select coalesce(sum(discount_minor), 0) from public.sales
        where branch_id = b and status = 'posted'
          and posted_at >= d::timestamp at time zone 'utc'
          and posted_at < (d + 1)::timestamp at time zone 'utc'),
    'branch report discounts match sales');
  perform pg_temp.check(
    not exists (
      select 1 from public.sales s
      where s.id in (select sale_id from public.sale_lines
                     where catalog_item_id in (pg_temp.ctx('item')::uuid, pg_temp.ctx('salon_item')::uuid))
        and (
          s.subtotal_minor - s.discount_minor <> s.total_minor
          or s.discount_minor <> (select sum(l.line_discount_minor) from public.sale_lines l where l.sale_id = s.id)
          or s.total_minor <> (select sum(l.line_total_minor) from public.sale_lines l where l.sale_id = s.id)
        )
    ),
    'sale and line amounts reconcile');

  perform pg_temp.check(
    not has_function_privilege('anon', 'public.checkout_sale(uuid,uuid,jsonb,text,text)', 'execute')
    and not has_function_privilege('anon', 'public.pos_charge_to_room(uuid,uuid,jsonb,text)', 'execute'),
    'anonymous users cannot execute checkout functions');
end;
$$;

rollback;
