# Hotel room maintenance (M31)

Migration: `supabase/migrations/20251228010000_m31_hotel_maintenance_booking.sql`. Apply M30 first.

## Workflow

In **Room allocation**, select a room and choose **Set to maintenance** or **Set to out of service**. Both states block new public and internal bookings and check-ins until staff choose **Return to service**. The block applies to all booking dates.

- Only the owner or an active member with `module.calendar.manage` in the room's branch can change its status. The server derives the branch from the room.
- A room with a checked-in guest cannot be taken out of service. Check out the guest first.
- Existing confirmed reservations are retained. The room panel lists them. Return the room to service before the guest checks in, or cancel the reservation.
- Returning a room to service preserves any pending cleaning. Housekeeping must then mark that room clean and ready.
- **Housekeeping** lists blocked rooms and offers **Return to service**. Marking a room clean cannot clear a maintenance block.
- **Rooms & stays** labels blocked rooms and disables them in the booking form. Staff with calendar management permission can read the room list for their branch.
- Each status change writes `hotel.room.status` to the audit log with the actor, branch, previous state, and new state. Repeating the same request does not create another audit entry.
- Direct API updates to room status are rejected so that changes go through the audited operation.

Public availability and public booking count only active rooms with `status = 'available'` and a housekeeping status other than `maintenance`.

## Deployment and recovery

Back up the database and apply M31 to staging before requesting authorization for production. Deploy the matching frontend after the migration. The migration does not change existing room or stay data.

If the frontend must be rolled back, retain M31 and return blocked rooms to service through the authorized RPC. A full database rollback requires an approved forward migration that restores the previous functions from M20, M24, and M30 and removes the M31 triggers and policy. Preserve the audit log.

## Local test

```bash
psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/hotel_maintenance_booking.sql
```

The test uses distinct users and rolls back its fixtures. Run it against a local database with the initial 14-room inventory.
