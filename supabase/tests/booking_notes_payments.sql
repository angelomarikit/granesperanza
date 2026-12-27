-- Local integration test for booking notes, cancellation, payments, and customer spending.
-- Run only against a disposable local database. All changes are rolled back.
begin;

insert into auth.users (id, email) values
  ('91000000-0000-4000-8000-000000000001', 'billing-owner@example.test'),
  ('91000000-0000-4000-8000-000000000002', 'billing-cashier@example.test');

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id, status)
select x.u::uuid, b.organization_id, b.business_id, b.id, r.id, 'active'
from (values
  ('91000000-0000-4000-8000-000000000001', 'salon_main', 'owner'),
  ('91000000-0000-4000-8000-000000000002', 'salon_main', 'cashier')
) x(u, code, role)
join public.branches b on b.code = x.code
join public.roles r on r.code = x.role;

create temporary table test_ids (name text primary key, id uuid) on commit drop;
grant all on test_ids to authenticated, anon;

do $$
declare
  b public.branches;
  v_item uuid;
  v_res jsonb;
  v_id uuid;
  v_type uuid;
  v_d date := (now() at time zone 'Asia/Manila')::date + 10;
begin
  for b in select * from public.branches loop
    insert into public.catalog_items (
      organization_id, business_id, branch_id, sku, name, item_type, unit_price_minor, track_inventory
    ) values (
      b.organization_id, b.business_id, b.id, 'BILLING-TEST', 'Billing test service', 'service', 100000, false
    ) returning id into v_item;
    insert into test_ids values ('item-' || b.code, v_item);
  end loop;

  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;

  v_res := public.public_book_with_note('salon', jsonb_build_object(
    'p_branch_code', 'salon_main',
    'p_service_id', (select id from test_ids where name = 'item-salon_main'),
    'p_start_at', v_d::text || 'T10:00:00+08:00',
    'p_full_name', 'Billing Salon Customer',
    'p_email', 'billing-salon@example.test',
    'p_idempotency_key', 'billing-test-salon'
  ), 'Please use the quiet room');
  insert into test_ids values ('salon', (v_res ->> 'appointment_id')::uuid);

  v_res := public.public_book_with_note('reception', jsonb_build_object(
    'p_contact_name', 'Billing Event Customer',
    'p_email', 'billing-event@example.test',
    'p_event_date', v_d,
    'p_guest_count', 20,
    'p_requirements', 'Vegetarian menu',
    'p_idempotency_key', 'billing-test-event'
  ), 'Arrive early');
  insert into test_ids values ('event', (v_res ->> 'inquiry_id')::uuid);

  reset role;
  select id into v_type from public.room_types where name = 'Queen' limit 1;
  set local role anon;
  v_res := public.public_book_with_note('hotel', jsonb_build_object(
    'p_branch_code', 'hotel_main',
    'p_room_type_id', v_type,
    'p_check_in', v_d,
    'p_check_out', v_d + 2,
    'p_guest_name', 'Billing Hotel Customer',
    'p_email', 'billing-hotel@example.test',
    'p_idempotency_key', 'billing-test-hotel'
  ), 'Late arrival');
  insert into test_ids values ('hotel', (v_res ->> 'stay_id')::uuid);

  begin
    perform public.get_billing_detail('hotel', (select id from test_ids where name = 'hotel'));
    raise exception 'anonymous detail access unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  reset role;
end;
$$;

select set_config('request.jwt.claim.sub', '91000000-0000-4000-8000-000000000001', true);
set local role authenticated;

do $$
declare
  v_salon uuid := (select id from test_ids where name = 'salon');
  v_event uuid := (select id from test_ids where name = 'event');
  v_hotel uuid := (select id from test_ids where name = 'hotel');
  d jsonb;
  r jsonb;
  r2 jsonb;
  v_customer uuid;
  v_total bigint;
  v_sale uuid;
  v_branch uuid := (select id from public.branches where code = 'salon_main');
begin
  d := public.get_billing_detail('appointment', v_salon);
  assert d ->> 'customer_note' = 'Please use the quiet room', 'salon note';
  assert d #>> '{financials,payment_status}' = 'unpaid', 'salon unpaid';
  assert public.get_billing_detail('event', v_event) ->> 'customer_note' = 'Arrive early', 'event note';
  assert public.get_billing_detail('hotel', v_hotel) ->> 'customer_note' = 'Late arrival', 'hotel note';
  v_customer := (d ->> 'customer_id')::uuid;

  r := public.record_billing_payment('appointment', v_salon, 20000, 'cash', 'down_payment', null, 'test-salon-1', 100000);
  r2 := public.record_billing_payment('appointment', v_salon, 20000, 'cash', 'down_payment', null, 'test-salon-1', 100000);
  assert r ->> 'payment_id' = r2 ->> 'payment_id', 'idempotent payment';
  assert public.get_billing_detail('appointment', v_salon) #>> '{financials,payment_status}' = 'down_payment', 'down payment';

  perform public.record_billing_payment('appointment', v_salon, 30000, 'card', 'partial', null, 'test-salon-2', 100000);
  assert public.get_billing_detail('appointment', v_salon) #>> '{financials,payment_status}' = 'partial', 'partial';

  begin
    perform public.record_billing_payment('appointment', v_salon, 60000, 'cash', 'partial', null, 'test-salon-over', 100000);
    raise exception 'overpayment unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm <> 'payment exceeds remaining balance' then raise; end if;
  end;

  r := public.finalize_booking_sale('appointment', v_salon, null, 50000, 'transfer', 'full', null, 'test-salon-final');
  v_sale := (r ->> 'sale_id')::uuid;
  d := public.get_billing_detail('appointment', v_salon);
  assert d #>> '{financials,payment_status}' = 'paid', 'salon paid: ' || d::text;
  assert (d #>> '{financials,net_paid_minor}')::bigint = 100000, 'salon net';
  assert public.get_billing_detail('sale', v_sale) #>> '{financials,payment_status}' = 'paid', 'sale paid';

  d := public.get_customer_spending(v_customer);
  assert (d #>> '{summary,net_paid_minor}')::bigint = 100000, 'customer net: ' || d::text;
  assert (d #>> '{summary,count}')::int = 1, 'customer deduplication';

  -- Standalone partial sale.
  r := public.checkout_pos_sale(
    v_branch, v_customer,
    jsonb_build_array(jsonb_build_object('catalog_item_id', (select id from test_ids where name = 'item-salon_main'), 'quantity', 1)),
    'cash', 'test-standalone', 40000, 'partial', null
  );
  v_sale := (r ->> 'sale_id')::uuid;
  assert public.get_billing_detail('sale', v_sale) #>> '{financials,payment_status}' = 'partial', 'standalone partial';
  perform public.record_billing_payment('sale', v_sale, 60000, 'cash', 'full', null, 'test-standalone-2', 100000);
  assert public.get_billing_detail('sale', v_sale) #>> '{financials,payment_status}' = 'paid', 'standalone paid';

  -- Reception confirmation and payment.
  perform public.confirm_event_reservation(v_event, 300000, 0);
  perform public.link_booking_customer('event', v_event, null, true);
  perform public.record_billing_payment('event', v_event, 100000, 'cash', 'down_payment', null, 'test-event-1', 300000);
  perform public.cancel_scheduled_booking('event', v_event, 'Customer changed plans');
  d := public.get_billing_detail('event', v_event);
  assert d ->> 'status' = 'cancelled', 'event cancelled';
  assert (d #>> '{financials,credit_minor}')::bigint = 100000, 'event credit';
  perform public.refund_cancelled_booking('event', v_event, 100000, 'cash', 'Cancelled event', 'test-event-refund');
  assert public.get_billing_detail('event', v_event) #>> '{financials,payment_status}' = 'refunded', 'event refund';

  -- Hotel down payment before check-in.
  d := public.get_billing_detail('hotel', v_hotel);
  v_total := (d #>> '{financials,total_minor}')::bigint;
  assert v_total > 0, 'hotel total';
  perform public.record_billing_payment('hotel', v_hotel, 10000, 'cash', 'down_payment', null, 'test-hotel-1', v_total);
  assert public.get_billing_detail('hotel', v_hotel) #>> '{financials,payment_status}' = 'down_payment', 'hotel down';
  perform public.hotel_check_in_stay(v_hotel, 1, null, null);
  d := public.get_billing_detail('hotel', v_hotel);
  assert (d #>> '{financials,total_minor}')::bigint >= v_total, 'hotel extra bed';

  -- Charge a hotel POS item to the room and verify no double counting.
  perform public.pos_charge_to_room(
    v_hotel, (select id from public.branches where code = 'hotel_main'),
    jsonb_build_array(jsonb_build_object('catalog_item_id', (select id from test_ids where name = 'item-hotel_main'), 'quantity', 1)),
    'test-hotel-room-charge'
  );
  d := public.get_billing_detail('hotel', v_hotel);
  perform public.hotel_check_out_stay(v_hotel, 'cash', (d #>> '{financials,balance_minor}')::bigint);
  d := public.get_billing_detail('hotel', v_hotel);
  assert d #>> '{financials,payment_status}' = 'paid', 'hotel checkout: ' || d::text;

  r := public.get_customer_spending((d ->> 'customer_id')::uuid);
  assert (r #>> '{summary,net_paid_minor}')::bigint = (d #>> '{financials,total_minor}')::bigint,
    'hotel customer net: ' || r::text;
  assert (r #>> '{summary,charges_minor}')::bigint = (d #>> '{financials,total_minor}')::bigint,
    'hotel customer charges: ' || r::text;

  perform public.list_branch_bookings(v_branch);
end;
$$;

select set_config('request.jwt.claim.sub', '91000000-0000-4000-8000-000000000002', true);

do $$
begin
  begin
    perform public.get_billing_detail('hotel', (select id from test_ids where name = 'hotel'));
    raise exception 'cross-branch access unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm <> 'booking not found or access denied' then raise; end if;
  end;

  begin
    perform public.get_customer_spending(
      (select customer_id from public.hotel_stays where id = (select id from test_ids where name = 'hotel'))
    );
    raise exception 'cross-branch customer access unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm not in ('customer not found or access denied', 'permission denied') then raise; end if;
  end;

  begin
    perform public.cancel_scheduled_booking('appointment', (select id from test_ids where name = 'salon'), 'test');
    raise exception 'paid cancellation unexpectedly succeeded';
  exception when raise_exception then
    if sqlerrm not like 'This booking has a posted sale%' then raise; end if;
  end;
end;
$$;

reset role;
rollback;
