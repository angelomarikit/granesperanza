# Phase 4 domain modules

## Salon (`salon_clinic` branches)

- **Appointments** with `schedule_appointment` RPC; therapist overlap blocked by `EXCLUDE` constraint.
- **Complete** via `complete_appointment` → `service_completions` + optional `commission_lines`.
- Catalog services use `item_type = service`.

## Reception (`reception_events`)

- **Inquiries** are not confirmed events (`status = inquiry`).
- **Confirm** creates quote + reservation via `confirm_event_reservation`.

## Hotel (`hotel`)

- **Room types** and **hotel_rooms** (catalog.manage).
- **Stays** via `book_hotel_stay`; confirmed overlaps rejected per room.
- **Housekeeping** tasks (manual list until check-out automation).

Sidebar shows domain links based on active branch **business division**.