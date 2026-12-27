# Public booking (Phase 5)

Anonymous visitors complete three journeys on the public site. All writes go through **security definer** RPCs granted to `anon`; they do not call staff-only RPCs.

## Journeys

| Route | RPCs | Outcome |
|-------|------|---------|
| `/book/salon` | `public_list_services`, `public_book_salon_appointment` | `appointments` row (staff optional) + customer upsert |
| `/book/reception` | `public_submit_reception_inquiry` | `event_inquiries` with status `inquiry` |
| `/book/hotel` | `public_hotel_availability`, `public_book_hotel_stay` | `hotel_stays` + room pick (`FOR UPDATE SKIP LOCKED`) |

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

When opened, both `/book/hotel` and the booking dialog immediately list the room types returned by `public_hotel_availability` as selectable options. Guests can choose a room type before or after entering dates; the selection is retained when dates change, and availability is checked for valid dates. If any of the four standard room types is missing from the database response, the form identifies the missing types. Queen, Deluxe and Queen Deluxe show 2 pax; Suite Deluxe shows 4 pax. Each of these four types describes one extra bed for one additional guest. Extra beds are informational on the public form and are charged at hotel check-in. Other room types retain their name, rate and availability.

Room types with no availability remain visible and cannot be selected. Queen Deluxe starts without dedicated rooms and becomes selectable when an assigned room is available for the chosen dates. The form checks availability again before submitting, and `public_book_hotel_stay` enforces availability in the database.

The public availability response does not include occupancy or extra-bed settings. The public descriptions therefore use the default M30 occupancy and extra-bed policy. If those settings change, update the descriptions in `src/public/data/hotelRoomTypes.ts`.

## Frontend

- Data layer: `src/public/data/publicBooking.ts`
- Pages: `src/public/pages/SalonBookingPage.tsx`, `ReceptionBookingPage.tsx`, `HotelBookingPage.tsx`
## Hotel room status

Since M31, public hotel availability and booking exclude inactive rooms and rooms under maintenance or out of service. See [hotel room maintenance](hotel-room-maintenance.md).
