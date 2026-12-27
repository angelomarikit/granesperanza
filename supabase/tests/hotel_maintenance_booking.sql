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
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'm31-owner@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'm31-hotel@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'm31-salon@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'm31-salon-sm@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5', 'm31-reception@example.test'),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6', 'm31-customer@example.test');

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


create function pg_temp.available(p_type text)
returns int language sql security definer set search_path = public as $$
  select (a->>'available_rooms')::int
  from jsonb_array_elements(public.public_hotel_availability('hotel_main', current_date + 10, current_date + 12)) a
  where a->>'room_type_name' = p_type
$$;

create function pg_temp.book(p_type text)
returns uuid language sql security definer set search_path = public as $$
  select (public.public_book_hotel_stay(
    'hotel_main',
    (select id from public.room_types
      where branch_id = '33333333-3333-4333-8333-333333333304' and name = p_type),
    current_date + 10, current_date + 12,
    'M31 guest', gen_random_uuid()::text || '@example.test'
  )->>'stay_id')::uuid
$$;

create function pg_temp.board_room(p_number text)
returns jsonb language sql security definer set search_path = public as $$
  select r
  from jsonb_array_elements(
    public.hotel_room_allocation_board('33333333-3333-4333-8333-333333333304', current_date + 10)->'rooms'
  ) r
  where r->>'room_number' = p_number
$$;

grant all on fixture to anon;

set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');

do $$
declare
  b uuid := '33333333-3333-4333-8333-333333333304';
  s uuid;
  st text;
begin
  assert pg_temp.available('Deluxe') = 8, 'initial Deluxe availability';
  assert pg_temp.available('Suite Deluxe') = 1, 'initial suite availability';

  -- Existing reservation is retained while the room is blocked.
  s := public.book_hotel_stay(b, pg_temp.room('402'), 'Existing reservation', current_date + 10, current_date + 12, true);
  insert into fixture values ('existing', s);
  assert pg_temp.available('Deluxe') = 7, 'reservation reduces availability';

  foreach st in array array['maintenance', 'out_of_service'] loop
    perform public.hotel_set_room_status(pg_temp.room('401'), st, b);
    assert pg_temp.available('Deluxe') = 6, st || ' reduces Deluxe availability';
    assert pg_temp.board_room('401')->>'display_status' = 'maintenance', 'board shows maintenance';
    assert pg_temp.board_room('401')->>'physical_status' = st, 'board returns exact status';

    perform public.hotel_set_room_status(pg_temp.room('409'), st, b);
    assert pg_temp.available('Suite Deluxe') = 0, 'suite unavailable';
    perform pg_temp.expect_error($q$select pg_temp.book('Suite Deluxe')$q$, 'no availability');
    perform pg_temp.expect_error(format(
      'select public.hotel_create_reservation(%L, %L, %L, current_date + 20, current_date + 21)',
      b, pg_temp.room('409'), 'Internal'), 'maintenance or out of service');
    perform pg_temp.expect_error(format(
      'select public.hotel_create_reservation(p_branch_id => %L, p_room_id => %L, p_guest_name => %L, p_check_in => current_date + 20, p_check_out => current_date + 21, p_check_in_now => true)',
      b, pg_temp.room('409'), 'Walk-in'), 'maintenance or out of service');
    perform pg_temp.expect_error(format(
      'select public.book_hotel_stay(%L, %L, %L, current_date + 20, current_date + 21, true)',
      b, pg_temp.room('409'), 'Legacy'), 'maintenance or out of service');
    perform pg_temp.expect_error(format(
      'select public.hotel_mark_room_ready(%L)', pg_temp.room('409')), 'Return to service');

    perform public.hotel_set_room_status(pg_temp.room('402'), st, b);
    assert (select status from public.hotel_stays where id = s) = 'confirmed', 'existing reservation retained';
    perform pg_temp.expect_error(format('select public.hotel_check_in_stay(%L)', s), 'maintenance or out of service');
    perform public.hotel_set_room_status(pg_temp.room('402'), 'available', b);

    perform public.hotel_set_room_status(pg_temp.room('401'), 'available', b);
    perform public.hotel_set_room_status(pg_temp.room('409'), 'available', b);
    assert pg_temp.available('Deluxe') = 7, 'Deluxe restored';
    assert pg_temp.available('Suite Deluxe') = 1, 'suite restored';
    assert pg_temp.board_room('401')->>'display_status' = 'available', 'board restored';
  end loop;

  -- Repeated requests are idempotent.
  perform public.hotel_set_room_status(pg_temp.room('401'), 'maintenance', b);
  perform public.hotel_set_room_status(pg_temp.room('401'), 'maintenance', b);
  perform public.hotel_set_room_status(pg_temp.room('401'), 'available', b);

  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('401'), 'occupied')$q$, 'invalid room status');
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('401'), null)$q$, 'invalid room status');
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('401'), 'maintenance', '33333333-3333-4333-8333-333333333301')$q$,
    'active branch');
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'maintenance')$q$,
    'room not found or access denied');

  -- Checked-in guests must check out first. Cleaning survives maintenance.
  s := public.hotel_create_reservation(
    p_branch_id => b, p_room_id => pg_temp.room('301'), p_guest_name => 'In house',
    p_check_in => current_date, p_check_out => current_date + 1, p_check_in_now => true);
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('301'), 'maintenance')$q$, 'checked-in guest');
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('301'), 'available')$q$, 'only rooms in maintenance');
  perform public.hotel_check_out_stay(s, 'cash', 350000);
  perform public.hotel_set_room_status(pg_temp.room('301'), 'maintenance');
  perform public.hotel_set_room_status(pg_temp.room('301'), 'available');
  assert pg_temp.board_room('301')->>'physical_status' = 'cleaning', 'cleaning preserved';
  perform public.hotel_mark_room_ready(pg_temp.room('301'));
  assert pg_temp.board_room('301')->>'physical_status' = 'available', 'cleaning completed';
  raise notice 'PASS: maintenance, out of service, restoration, and existing stays';
end;
$$;

reset role;

-- Public booking skips the first room when it is blocked.
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');
select public.hotel_set_room_status(pg_temp.room('401'), 'maintenance');
select public.hotel_set_room_status(pg_temp.room('403'), 'out_of_service');
update public.hotel_rooms set is_active = false where id = pg_temp.room('404');
update public.hotel_rooms set housekeeping_status = 'maintenance' where id = pg_temp.room('405');

set local role anon;
select pg_temp.as_user(null);
do $$
begin
  assert pg_temp.available('Deluxe') = 3, 'public count excludes all blocked rooms';
  insert into fixture values ('public1', pg_temp.book('Deluxe'));
  insert into fixture values ('public2', pg_temp.book('Deluxe'));
  insert into fixture values ('public3', pg_temp.book('Deluxe'));
  perform pg_temp.expect_error($q$select pg_temp.book('Deluxe')$q$, 'no availability');
  perform pg_temp.expect_error(
    $q$select public.hotel_set_room_status(pg_temp.room('401'), 'available')$q$, 'permission denied');
end;
$$;
reset role;

do $$
begin
  assert (
    select array_agg(r.room_number order by r.room_number)
    from public.hotel_stays s join public.hotel_rooms r on r.id = s.room_id
    where s.id in (select id from fixture where name like 'public%')
  ) = array['406','407','408'], 'public booking assigns only bookable rooms';
  raise notice 'PASS: public availability and room selection';
end;
$$;

-- Owner can restore legacy housekeeping maintenance.
set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');
select public.hotel_set_room_status(pg_temp.room('405'), 'available');
select pg_temp.expect_error(
  $$update public.hotel_rooms set status = 'available' where id = pg_temp.room('401')$$,
  'use the room status action');
select pg_temp.expect_error(
  $$update public.hotel_rooms set housekeeping_status = 'maintenance' where id = pg_temp.room('406')$$,
  'use the room status action');
update public.hotel_rooms set display_name = 'Room 406 renamed' where id = pg_temp.room('406');

-- Other branches and customers are denied.
do $$
declare u uuid;
begin
  foreach u in array array[
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa6'
  ]::uuid[] loop
    perform pg_temp.as_user(u);
    perform pg_temp.expect_error(
      $q$select public.hotel_set_room_status(pg_temp.room('401'), 'available')$q$,
      'room not found or access denied');
  end loop;
end;
$$;

reset role;

-- A capability held in another branch does not authorize changes in the hotel.
insert into public.memberships (user_id, organization_id, business_id, branch_id, role_id)
select 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', b.organization_id, b.business_id, b.id, r.id
from public.branches b cross join public.roles r
where b.code = 'hotel_main' and r.code = 'customer';

update public.memberships set status = 'suspended'
where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';

set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3');
select pg_temp.expect_error(
  $$select public.hotel_set_room_status(pg_temp.room('401'), 'available')$$,
  'room not found or access denied');
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');
select pg_temp.expect_error(
  $$select public.hotel_set_room_status(pg_temp.room('401'), 'available')$$,
  'room not found or access denied');

-- Read access to the room list is limited to authorized branches.
reset role;
set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');
do $$ begin
  assert (select count(*) from public.hotel_rooms where branch_id = '33333333-3333-4333-8333-333333333304') = 14,
    'owner reads hotel rooms';
end $$;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3');
do $$ begin
  assert (select count(*) from public.hotel_rooms where branch_id = '33333333-3333-4333-8333-333333333304') = 0,
    'customer membership cannot read hotel rooms';
end $$;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4');
do $$ begin
  assert (select count(*) from public.hotel_rooms where branch_id = '33333333-3333-4333-8333-333333333304') = 0,
    'other branch cannot read hotel rooms';
end $$;
reset role;
update public.memberships set status = 'active'
where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
set local role authenticated;
select pg_temp.as_user('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2');
do $$
declare changed int;
begin
  assert (select count(*) from public.hotel_rooms where branch_id = '33333333-3333-4333-8333-333333333304') = 14,
    'hotel staff reads hotel rooms';
  update public.hotel_rooms set display_name = 'Unauthorized rename'
  where id = pg_temp.room('401');
  get diagnostics changed = row_count;
  assert changed = 0, 'room list read access does not grant direct writes';
  raise notice 'PASS: room list read permissions';
end $$;

reset role;
do $$
begin
  assert (
    select count(*) from public.audit_log
    where action = 'hotel.room.status'
      and entity_id = pg_temp.room('401')
  ) = 7, 'only actual status changes are audited';
  assert exists (
    select 1 from public.audit_log
    where action = 'hotel.room.status'
      and entity_id = pg_temp.room('409')
      and actor_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
      and branch_id = '33333333-3333-4333-8333-333333333304'
      and metadata->>'previous_status' = 'available'
      and metadata->>'status' = 'maintenance'
  ), 'audit records actor, branch, and transition';
  raise notice 'PASS: permissions and audit';
end;
$$;

rollback;
