-- Run against a local database after all migrations:
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/hotel_rooms_extra_beds.sql
-- All fixture data is rolled back.
begin;

create function pg_temp.expect_error(p_sql text, p_pattern text)
returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm ilike '%' || p_pattern || '%' then
      raise notice 'PASS: rejected with "%"', sqlerrm;
      return;
    end if;
    raise exception 'Unexpected error for [%]: % (expected %)', p_sql, sqlerrm, p_pattern;
  end;
  raise exception 'Expected failure for [%]', p_sql;
end;
$$;

create function pg_temp.as_user(p_user uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), true);
end;
$$;

create function pg_temp.room(p_number text)
returns uuid language sql security definer set search_path = public as $$
  select id from public.hotel_rooms
  where branch_id = '33333333-3333-4333-8333-333333333304' and room_number = p_number
$$;

create temp table fixture (name text primary key, id uuid);
grant all on fixture to authenticated;

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'm30-owner@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'm30-hotel@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'm30-salon@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'm30-salon-sm@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'm30-reception@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6', 'm30-customer@example.test');

insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id)
select v.user_id::uuid, b.organization_id, b.business_id, b.id, r.id
from (values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'hotel_main', 'owner'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'hotel_main', 'branch_staff'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'salon_main', 'branch_manager'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'salon_sm', 'branch_manager'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'reception_main', 'branch_manager'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6', 'hotel_main', 'customer')
) v(user_id, branch_code, role_code)
join public.branches b on b.code = v.branch_code
join public.roles r on r.code = v.role_code;

insert into public.room_types (id, organization_id, business_id, branch_id, name, base_rate_minor)
select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', organization_id, business_id, id, 'M30 other branch', 100
from public.branches where code = 'salon_main';

do $$
declare
  b uuid := '33333333-3333-4333-8333-333333333304';
begin
  assert (select count(*) from public.hotel_rooms where branch_id = b) = 14, '14 rooms';
  assert (select array_agg(r.room_number order by r.room_number)
          from public.hotel_rooms r join public.room_types t on t.id = r.room_type_id
          where r.branch_id = b and t.name = 'Queen') = array['301','302','303','304','305'], 'Queen rooms';
  assert (select array_agg(r.room_number order by r.room_number)
          from public.hotel_rooms r join public.room_types t on t.id = r.room_type_id
          where r.branch_id = b and t.name = 'Deluxe') =
          array['401','402','403','404','405','406','407','408'], 'Deluxe rooms';
  assert (select t.name from public.hotel_rooms r join public.room_types t on t.id = r.room_type_id
          where r.id = pg_temp.room('409')) = 'Suite Deluxe', 'Suite Deluxe room';
  assert not exists (select 1 from public.hotel_rooms r join public.room_types t on t.id = r.room_type_id
          where r.branch_id = b and t.name = 'Queen Deluxe'), 'Queen Deluxe starts empty';
  assert (select count(*) from public.room_types where branch_id = b
          and ((name in ('Queen','Deluxe','Queen Deluxe') and max_guests = 2 and included_guests = 2)
            or (name = 'Suite Deluxe' and max_guests = 4 and included_guests = 4))
          and extra_bed_allowed) = 4, 'capacities and extra bed policy';
  assert (select (a->>'available_rooms')::int
          from jsonb_array_elements(public.public_hotel_availability('hotel_main', current_date, current_date + 2)) a
          where a->>'room_type_name' = 'Queen Deluxe') = 0, 'Queen Deluxe public availability';
  raise notice 'PASS: inventory and capacities';
end;
$$;

-- Owner configures prices through the authenticated API role.
set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');

do $$
declare t record;
begin
  for t in select id from public.room_types
    where branch_id = '33333333-3333-4333-8333-333333333304'
  loop
    perform public.hotel_update_room_type_settings(t.id, '{"extra_bed_minor": 75000}'::jsonb);
  end loop;
end;
$$;

select pg_temp.expect_error(
  $$select public.hotel_update_room_type_settings(
    (select id from public.room_types where name = 'Queen'), '{"extra_bed_minor": -1}')$$,
  'check constraint');
select pg_temp.expect_error(
  $$select public.hotel_update_room_settings(pg_temp.room('408'),
    p_room_type_id => 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  'does not belong');
select pg_temp.expect_error(
  $$update public.hotel_rooms set room_type_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    where id = pg_temp.room('408')$$,
  'does not belong');

-- Hotel staff performs check-in.
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');

do $$
declare
  b uuid := '33333333-3333-4333-8333-333333333304';
  s uuid;
  f jsonb;
  board jsonb;
begin
  -- Walk-in without extra bed.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('301'), p_guest_name => 'No bed',
    p_check_in => current_date, p_check_out => current_date + 2,
    p_adults => 2, p_check_in_now => true);
  f := public.hotel_folio_detail(s);
  assert (f->'stay'->>'extra_beds')::int = 0, 'no extra beds stored';
  assert jsonb_array_length(f->'lines') = 1, 'only room charge';
  assert (f->>'balance_minor')::bigint = 700000, 'room balance';

  -- Walk-in with extra bed and an additional guest.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('302'), p_guest_name => 'With bed',
    p_check_in => current_date, p_check_out => current_date + 2,
    p_adults => 3, p_check_in_now => true, p_extra_beds => 1);
  insert into fixture values ('walkin', s);
  f := public.hotel_folio_detail(s);
  assert (f->'stay'->>'extra_beds')::int = 1, 'extra bed stored';
  assert jsonb_array_length(f->'lines') = 2, 'room and extra bed charges';
  assert (f->>'balance_minor')::bigint = 775000, 'extra bed balance';
  assert (select count(*) from public.folio_lines l join public.guest_folios g on g.id = l.folio_id
          where g.stay_id = s and l.entry_type = 'service_charge' and l.amount_minor = 75000) = 1,
          'service charge line';

  -- Reservation stores the request and charges only at arrival.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('401'), p_guest_name => 'Reserved',
    p_check_in => current_date, p_check_out => current_date + 1,
    p_adults => 2, p_children => 1, p_extra_beds => 1);
  insert into fixture values ('reserved', s);
  f := public.hotel_folio_detail(s);
  assert (f->>'balance_minor')::bigint = 350000, 'reservation not charged for extra bed';

  perform pg_temp.expect_error(format(
    'select public.hotel_check_in_stay(%L, 0)', s), 'guest count exceeds');
  assert (select status from public.hotel_stays where id = s) = 'confirmed', 'failed check-in rolls back';

  perform public.hotel_check_in_stay(s);
  f := public.hotel_folio_detail(s);
  assert (f->>'balance_minor')::bigint = 425000, 'arrival charges saved extra bed';
  perform pg_temp.expect_error(format('select public.hotel_check_in_stay(%L, 1)', s), 'cannot check in');

  -- Reserved arrival without extra bed.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('402'), p_guest_name => 'Arrival',
    p_check_in => current_date, p_check_out => current_date + 1, p_adults => 2);
  insert into fixture values ('arrival', s);
  perform public.hotel_check_in_stay(s, 0);
  assert (public.hotel_folio_detail(s)->>'balance_minor')::bigint = 350000, 'arrival without extra bed';

  -- Add after check-in; stale retry is rejected.
  perform public.hotel_add_extra_beds(s, 1, 0, 3, 0);
  assert (public.hotel_folio_detail(s)->>'balance_minor')::bigint = 425000, 'post check-in charge';
  perform pg_temp.expect_error(format('select public.hotel_add_extra_beds(%L, 1, 0)', s), 'extra beds changed');
  perform pg_temp.expect_error(format('select public.hotel_add_extra_beds(%L, 1, 1)', s), 'between 0 and 1');

  -- Suite capacity.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('409'), p_guest_name => 'Suite',
    p_check_in => current_date, p_check_out => current_date + 1,
    p_adults => 5, p_check_in_now => true, p_extra_beds => 1);
  assert (public.hotel_folio_detail(s)->>'balance_minor')::bigint = 425000, 'suite with extra bed';

  board := public.hotel_room_allocation_board(b, current_date);
  assert jsonb_array_length(board->'rooms') = 14, 'board rooms';
  assert board->'rooms'->0->>'room_number' = '301', 'board sorting';
  assert (board->'rooms'->1->>'extra_beds')::int = 1, 'board extra beds';
  assert board->'room_types' ? 'Queen Deluxe', 'board lists unassigned type';
  raise notice 'PASS: check-in, reservations, and folio charges';
end;
$$;

select pg_temp.expect_error(
 $$select public.hotel_create_reservation(
   p_branch_id => '33333333-3333-4333-8333-333333333304', p_room_id => pg_temp.room('303'),
   p_guest_name => 'Too many', p_check_in => current_date, p_check_out => current_date + 1,
   p_adults => 3, p_check_in_now => true)$$, 'guest count exceeds');
select pg_temp.expect_error(
 $$select public.hotel_create_reservation(
   p_branch_id => '33333333-3333-4333-8333-333333333304', p_room_id => pg_temp.room('303'),
   p_guest_name => 'Negative', p_check_in => current_date, p_check_out => current_date + 1,
   p_extra_beds => -1)$$, 'between 0 and 1');
select pg_temp.expect_error(
 $$select public.hotel_create_reservation(
   p_branch_id => '33333333-3333-4333-8333-333333333304', p_room_id => pg_temp.room('303'),
   p_guest_name => 'Too many beds', p_check_in => current_date, p_check_out => current_date + 1,
   p_extra_beds => 2)$$, 'between 0 and 1');
select pg_temp.expect_error(
 $$select public.hotel_update_room_type_settings(
   (select (r->>'room_type_id')::uuid from jsonb_array_elements(
     public.hotel_room_allocation_board('33333333-3333-4333-8333-333333333304', current_date)->'rooms') r limit 1),
   '{"extra_bed_minor": 1}')$$, 'capability denied');
-- Direct updates are blocked by grants or filtered out by row-level security.
do $$
declare changed int;
begin
  begin
    update public.hotel_stays set extra_beds = 0
    where id = (select id from fixture where name = 'walkin');
    get diagnostics changed = row_count;
    assert changed = 0, 'direct update blocked';
  exception when insufficient_privilege then
    null;
  end;
  raise notice 'PASS: direct stay updates blocked';
end;
$$;
select pg_temp.expect_error(
 $$select public._hotel_create_floor_room_types()$$, 'permission denied');

reset role;

-- Public booking has no folio until check-in with an extra bed.
insert into fixture
select 'public', (public.public_book_hotel_stay(
  'hotel_main',
  (select id from public.room_types where branch_id = '33333333-3333-4333-8333-333333333304' and name = 'Queen'),
  current_date, current_date + 2, 'Public guest', 'm30-public@example.test')->>'stay_id')::uuid;

insert into fixture
select 'closed', public.book_hotel_stay(
  '33333333-3333-4333-8333-333333333304', pg_temp.room('403'), 'Closed',
  current_date, current_date + 1, true)
from (select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1')) x;

insert into public.guest_folios (organization_id, business_id, branch_id, stay_id, status)
select organization_id, business_id, branch_id, id, 'closed'
from public.hotel_stays where id = (select id from fixture where name = 'closed');

set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');

do $$
declare s uuid; f jsonb;
begin
  select id into s from fixture where name = 'public';
  perform public.hotel_check_in_stay(s, 1, 2, 0);
  f := public.hotel_folio_detail(s);
  assert (f->>'balance_minor')::bigint = 775000, 'public booking folio created with room and extra bed';

  select id into s from fixture where name = 'closed';
  perform pg_temp.expect_error(format('select public.hotel_check_in_stay(%L, 1)', s), 'folio closed');
  assert (select status = 'confirmed' and extra_beds = 0 from public.hotel_stays where id = s),
    'closed folio rolls back check-in';
  raise notice 'PASS: missing and closed folios';
end;
$$;

-- Owner disables extra beds for one type and reassigns a room.
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');
select public.hotel_update_room_type_settings(
  (select id from public.room_types where branch_id = '33333333-3333-4333-8333-333333333304' and name = 'Deluxe'),
  '{"extra_bed_minor": 99000}');

do $$
declare
  b uuid := '33333333-3333-4333-8333-333333333304';
  s uuid;
  q uuid;
begin
  -- Existing folio snapshots do not change with rates.
  select id into s from fixture where name = 'arrival';
  assert (public.hotel_folio_detail(s)->>'balance_minor')::bigint = 425000, 'posted price is immutable';

  select id into q from public.room_types where branch_id = b and name = 'Queen Deluxe';
  perform public.hotel_update_room_settings(pg_temp.room('408'), p_room_type_id => q);
  assert (select (a->>'available_rooms')::int
          from jsonb_array_elements(public.public_hotel_availability('hotel_main', current_date, current_date + 1)) a
          where a->>'room_type_name' = 'Queen Deluxe') = 1, 'manual Queen Deluxe assignment';

  perform public.hotel_update_room_type_settings(q, '{"extra_bed_allowed": false}');
  perform pg_temp.expect_error(
    $q$select public.hotel_create_reservation(
      p_branch_id => '33333333-3333-4333-8333-333333333304', p_room_id => pg_temp.room('408'),
      p_guest_name => 'Disallowed', p_check_in => current_date, p_check_out => current_date + 1,
      p_extra_beds => 1)$q$, 'not allowed');
  perform pg_temp.expect_error(
    format('select public.hotel_update_room_settings(pg_temp.room(''401''), p_room_type_id => %L)', q),
    'existing stay exceeds');

  -- Checkout settles the complete balance.
  select id into s from fixture where name = 'walkin';
  perform pg_temp.expect_error(
    format('select public.hotel_check_out_stay(%L, ''cash'', 700000)', s), 'outstanding balance');
  perform public.hotel_check_out_stay(s, 'cash', 775000);
  assert (public.hotel_folio_detail(s)->>'balance_minor')::bigint = 0, 'checkout settled';
  perform pg_temp.expect_error(format('select public.hotel_add_extra_beds(%L, 1, 1)', s), 'not checked in');
  raise notice 'PASS: policy, reassignment, and checkout';
end;
$$;

-- Other branches and a customer cannot check in or add beds.
do $$
declare
  u uuid;
  s uuid;
begin
  select id into s from fixture where name = 'closed';
  foreach u in array array[
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6'
  ]::uuid[] loop
    perform pg_temp.as_user(u);
    perform pg_temp.expect_error(format('select public.hotel_check_in_stay(%L, 1)', s),
      case when u = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6' then 'capability denied' else 'branch access denied' end);
    perform pg_temp.expect_error(
      format('select public.hotel_add_extra_beds(%L, 1, 1)', (select id from fixture where name = 'reserved')),
      case when u = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6' then 'capability denied' else 'branch access denied' end);
    if u <> 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6' then
      assert (select count(*) from public.hotel_stays
              where branch_id = '33333333-3333-4333-8333-333333333304') = 0, 'cross-branch stays hidden';
      assert (select count(*) from public.folio_lines
              where branch_id = '33333333-3333-4333-8333-333333333304') = 0, 'cross-branch folio hidden';
    end if;
  end loop;
end;
$$;

reset role;
select pg_temp.as_user(null);
set local role anon;
select pg_temp.expect_error(
 $$select public.hotel_check_in_stay('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 1)$$, 'permission denied');
select pg_temp.expect_error(
 $$select public.hotel_add_extra_beds('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 1, 0)$$, 'permission denied');

reset role;
do $$
begin
  assert (select count(*) from public.audit_log where action = 'hotel.extra_bed.charge') = 5,
    'each extra bed charge audited';
  raise notice 'PASS: permissions and audit';
end;
$$;

rollback;
