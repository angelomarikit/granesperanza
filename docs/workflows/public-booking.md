# Public booking (Phase 5)

Anonymous visitors complete three journeys on the public site. All writes go through **security definer** RPCs granted to `anon`; they do not call staff-only RPCs.

## Journeys

| Route | RPCs | Outcome |
|-------|------|---------|
| `/book/salon` | `public_list_services`, `public_book_salon_appointment` | `appointments` row (staff optional) + customer upsert |
| `/book/reception` | `public_submit_reception_inquiry` | `event_inquiries` with status `inquiry` |
| `/book/hotel` | `public_request_hotel_stay` | `hotel_booking_requests` with status `pending`; staff assign a room later |

## Safety

- **Rate limit:** `public_assert_rate_limit` — max 15 log rows per email per hour (`public_booking_log`).
- **Idempotency:** optional `p_idempotency_key` on booking RPCs; duplicates return `{ status: 'duplicate' }`.
- **Published catalog only:** active `catalog_items` with `item_type = 'service'`, `bookable_online = true`, for the selected branch (`salon_main` / `salon_sm`). Baseline menu is seeded from the owner pricelist (see `docs/data/salon-pricelist.md`); staff can add more via **POS → Quick add service** or **Catalog**. The public salon form shows service **name and duration only** (prices appear in POS).
- **Staff exposure:** bookable staff list returns `display_name` only; no internal calendar.
- **Reception:** inquiries are not confirmed reservations until staff quote/confirm internally.

## Deferred (owner approval)

- PayMongo deposits (Edge Function + webhook idempotency).
- Email/SMS notifications and delivery logs.
- n8n / external automation API.

## Operations checklist

1. Apply migration `20251213210000_m20_public_booking.sql` on remote.
2. Ensure salon branches have **service** catalog rows with `duration_minutes`.
3. Ensure hotel has `room_types` and `hotel_rooms` with status `available`.
4. Staff `memberships` are used on the internal calendar; public salon booking does not require therapist selection.
5. Verify anon calls from the public app (no staff session).

## Hotel room types

Both `/book/hotel` and the booking dialog immediately show two room types:

- **Queen Deluxe:** 2 persons; can add 1 extra bed.
- **Suite Deluxe:** 4 persons; can add 1 extra bed.

The form shows only the room type names and occupancy information, without prices or availability counts. Guests can submit a request for either type even when every room is booked. A request does not reserve a room. Retrying the same request with the same idempotency key returns the existing request.

Authorized hotel staff see requests in Rooms & stays, Room allocation, Calendar, and POS. Staff with `module.calendar.manage` can assign an available room of the requested type, which creates a confirmed stay with the customer's note, or cancel the request with a reason. Staff with `module.pos.use` can also view requests for their branch.

The previous `public_hotel_availability` and `public_book_hotel_stay` functions remain for previously loaded versions of the site. The current frontend does not call them.

## Frontend

- Data layer: `src/public/data/publicBooking.ts`
- Pages: `src/public/pages/SalonBookingPage.tsx`, `ReceptionBookingPage.tsx`, `HotelBookingPage.tsx`
## Hotel room status

Since M31, assigning a room to a hotel request excludes inactive rooms and rooms under maintenance or out of service. See [hotel room maintenance](hotel-room-maintenance.md).
