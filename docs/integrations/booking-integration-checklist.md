# Booking integration checklist

Use before go-live and when enabling optional automations.

## Required for current Phase 5

- [ ] Remote migration `20251213210000_m20_public_booking` applied.
- [ ] `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in deployment (Vercel).
- [ ] Salon: at least one active **service** per bookable branch with `duration_minutes`.
- [ ] Salon: active staff **memberships** on `salon_main` / `salon_sm`.
- [ ] Hotel: `room_types` + `hotel_rooms` (`status = available`).
- [ ] Smoke-test all three routes logged out.

## Optional (not implemented)

- [ ] PayMongo merchant account + Edge Function webhook (idempotent).
- [ ] Transactional email provider + templates.
- [ ] SMS provider + delivery logs.
- [ ] n8n or external webhook scopes documented and rate-limited.