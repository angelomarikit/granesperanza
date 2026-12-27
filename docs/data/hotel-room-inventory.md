# Hotel room inventory

## Current inventory (M34)

Migration `20251230020000_m34_hotel_two_room_types_requests.sql` establishes the current inventory:

| Type | Occupancy | Rooms |
| --- | --- | --- |
| Queen Deluxe | 2 persons; can add 1 extra bed | 301–305, 401–408 |
| Suite Deluxe | 4 persons; can add 1 extra bed | 409 |

M34 converts both the original rooms 101–114 and the rooms created by M30, including when M30 skipped conversion because stays already existed. Original rooms 101–105 become 301–305, and 106–114 become 401–409. Room IDs, stays, and financial records are retained. Existing stays without a price snapshot receive one before conversion. Previous room types are deactivated and retained for history. Conflicting room numbers or unrecognized custom rooms stop the migration with an error.

If an existing stay exceeds the new capacity, M34 retains the stay and records the number of stays to review in the `hotel.inventory.m34` audit entry. Staff should review those stays and reassign rooms where needed. Apply migrations in order through M34 before deploying the matching frontend.

See [public booking](../workflows/public-booking.md) for the current customer request workflow.

## Historical M30 inventory and migration

The following sections describe the earlier M30 migration. M34 supersedes its four room types.


Migration: `supabase/migrations/20251228000000_m30_hotel_rooms_floors_types.sql`.

**The owner must approve M30 before it is applied to production.** Apply and verify it on a local or staging database first.

## Inventory

| Type | Guests included / maximum | Rooms |
| --- | --- | --- |
| Queen | 2 | 301–305 |
| Deluxe | 2 | 401–408 |
| Queen Deluxe | 2 | None initially; assign rooms only after the owner confirms |
| Suite Deluxe | 4 | 409 |

Each type allows one extra bed, which accommodates one additional guest.

## Automatic migration

When Hotel Main has no stay records and its inventory consists only of the original M24 rooms (101–114, Standard), or is empty, M30 creates the four types and maps the rooms in order: 101–105 become 301–305, and 106–114 become 401–409. Missing rooms are inserted.

Existing room IDs are retained so housekeeping tasks and room status remain attached. Default display names are updated; custom display names are retained. The unused Standard type is removed.

No separate prices were specified for the new types. New types copy the existing Standard nightly rate (₱3,500 in the original seed), extra-guest rates, check-in times, and amenities. Extra beds start at ₱0, as specified by the default in the plan. Before taking guests, a catalog manager should review nightly rates and set extra-bed prices in **Rooms & stays → Room types and rates**.

If Hotel Main has **any** stay record, including cancelled and checked-out stays, M30 leaves its rooms and room types unchanged and emits a notice. It also skips conversion if the inventory is customized, conflicts with the target room numbers, or a target type is inactive. The new columns and check-in functions are still installed. The audit log records `hotel.inventory.m30_skipped` with the reason.

## Extra beds and folios

- Staff can select an extra bed for a walk-in check-in, a reservation, or an arriving reservation. A reservation stores the request; the charge is posted at check-in.
- Staff can add an extra bed to a checked-in stay from the room panel.
- The folio receives a `service_charge` equal to `extra_bed_minor × extra_beds`, once for the whole stay. Changing a room type's rate does not change posted folio lines.
- Public and legacy bookings previously had no folio. Checking one in with an extra bed creates a folio containing the room charge and the extra-bed charge. Checking one in without an extra bed retains the previous behavior.
- Removing a posted extra-bed charge requires a traceable financial correction by an administrator; the room panel does not delete posted charges.
- Extra-bed charges, check-ins, rate changes, and room assignments are recorded in the audit log.

## Before applying

1. Take a database backup.
2. Review the current inventory and stays:

```sql
select r.id, r.room_number, r.display_name, rt.name as room_type, r.status, r.is_active
from public.hotel_rooms r
join public.room_types rt on rt.id = r.room_type_id
where r.branch_id = '33333333-3333-4333-8333-333333333304'
order by r.room_number;

select s.id, r.room_number, s.status, s.check_in, s.check_out, s.adults, s.children
from public.hotel_stays s
join public.hotel_rooms r on r.id = s.room_id
where s.branch_id = '33333333-3333-4333-8333-333333333304'
order by s.check_in;
```

3. Obtain owner approval, apply M30 during a maintenance window, and deploy the matching frontend.
4. Ask staff to sign in again and verify the allocation board.

## Manual conversion when M30 skipped the inventory

Use a maintenance window and pause bookings. Preserve room IDs: renumbering a room keeps its stays, folios, and housekeeping tasks attached. Confirm the physical mapping with the owner before running this procedure.

The original Standard type allowed four guests. Review every confirmed or checked-in stay with more guests than the destination type allows, and move that stay to Suite Deluxe or otherwise resolve it with the owner first.

The following example uses the same mapping as the automatic migration. Run it as a database administrator. It ends in `rollback` so the result can be inspected safely; after reviewing it, rerun with `commit` in place of the final `rollback`.

```sql
begin;

lock table public.room_types, public.hotel_rooms, public.hotel_stays, public.housekeeping_tasks
  in share row exclusive mode;

select public._hotel_create_floor_room_types();

create temp table m30_mapping on commit drop as
select
  (100 + i)::text as old_number,
  (case when i <= 5 then 300 + i else 400 + i - 5 end)::text as new_number,
  case
    when i <= 5 then 'Queen'
    when i <= 13 then 'Deluxe'
    else 'Suite Deluxe'
  end as type_name
from generate_series(1, 14) i;

do $$
declare
  b uuid := '33333333-3333-4333-8333-333333333304';
begin
  if exists (
    select 1
    from public.hotel_rooms r
    join public.room_types rt on rt.id = r.room_type_id
    where r.branch_id = b
      and (
        rt.name <> 'Standard'
        or r.room_number not in (select old_number from m30_mapping)
      )
  ) then
    raise exception 'inventory differs from the expected original rooms; adapt the mapping';
  end if;

  if exists (
    select 1
    from public.hotel_stays s
    join public.hotel_rooms r on r.id = s.room_id
    join m30_mapping m on m.old_number = r.room_number
    join public.room_types t on t.branch_id = b and t.name = m.type_name
    where r.branch_id = b
      and s.status in ('confirmed', 'checked_in')
      and (
        not t.is_active
        or s.adults + s.children > t.max_guests + s.extra_beds
        or (s.extra_beds > 0 and not t.extra_bed_allowed)
      )
  ) then
    raise exception 'resolve stays that exceed the destination room capacity';
  end if;

  update public.hotel_rooms r
  set room_number = m.new_number,
      room_type_id = t.id,
      display_name = case
        when r.display_name is null or r.display_name in (m.old_number, 'Room ' || m.old_number)
          then 'Room ' || m.new_number
        else r.display_name
      end
  from m30_mapping m
  join public.room_types t on t.branch_id = b and t.name = m.type_name
  where r.branch_id = b and r.room_number = m.old_number;

  insert into public.hotel_rooms (
    organization_id, business_id, branch_id, room_type_id, room_number, display_name
  )
  select br.organization_id, br.business_id, br.id, t.id, m.new_number, 'Room ' || m.new_number
  from m30_mapping m
  join public.branches br on br.id = b
  join public.room_types t on t.branch_id = b and t.name = m.type_name
  where not exists (
    select 1 from public.hotel_rooms r
    where r.branch_id = b and r.room_number = m.new_number
  );

  -- Retain the old type for history and deactivate it.
  update public.room_types
  set is_active = false
  where branch_id = b and name = 'Standard';

  perform public.write_audit_log(
    br.organization_id, br.id, 'hotel.inventory.m30_manual', 'branch', br.id,
    jsonb_build_object('rooms', 14)
  )
  from public.branches br where br.id = b;
end;
$$;

select r.room_number, rt.name, count(s.id) as stays
from public.hotel_rooms r
join public.room_types rt on rt.id = r.room_type_id
left join public.hotel_stays s on s.room_id = r.id
where r.branch_id = '33333333-3333-4333-8333-333333333304'
group by r.id, r.room_number, rt.name
order by r.room_number;

rollback;
```

Existing folio descriptions retain the room number recorded when the charge was posted. Existing folio amounts remain unchanged.

The current public availability function lists every room type, including inactive ones. After a manual conversion, the retained Standard type can therefore still appear publicly with zero available rooms. It cannot be booked once no rooms use it.

## Assigning Queen Deluxe later

After the owner confirms which rooms to use, open **Rooms & stays → Change a room's type**, select the room, choose **Queen Deluxe**, and save. This requires `module.catalog.manage`. Until then, the public booking form shows Queen Deluxe as unavailable. After assignment, guests can select it when a room is available for their dates.

## Recovery

Restore the pre-migration backup if the migration must be fully reversed and no subsequent transactions need to be retained. If new transactions exist, prefer an owner-approved forward correction that preserves stays and folio lines. Do not delete stays or folio records to rerun the migration.

## Local test

```bash
psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/hotel_rooms_extra_beds.sql
```

The test expects the initial M30 inventory and rolls back its fixtures.
