# Salon & Wellness pricelist catalog

## Source

Owner spreadsheet: **GRAN ESPERANZA - PRICELIST & SERVICES.xlsx**, sheet **CLINIC** (not HOTEL).

Canonical generated list:

- [`src/domains/salon/data/salon-pricelist-catalog.ts`](../../src/domains/salon/data/salon-pricelist-catalog.ts) — CLINIC sheet + 9 Your Perfect Choice session extras @ ₱399 (61 services total)
- Seed migrations: [`m27`](../../supabase/migrations/20251221110000_m27_salon_pricelist_seed.sql), [`m28`](../../supabase/migrations/20251221120000_m28_salon_ypc_session_extras.sql)

Regenerate after spreadsheet changes:

```bash
node scripts/generate-salon-pricelist.mjs "C:\path\to\GRAN ESPERANZA - PRICELIST & SERVICES.xlsx"
```

Review names/SKUs, then update the migration if the TS file changed.

## Branches

Every row is upserted for **`salon_main`** and **`salon_sm`** (`on conflict (branch_id, sku)`).

## Naming rules

- Package + per-session pairs become two services (e.g. `Snow White Underarm — Package` and `… — Per session`).
- Lash sections prefix style (Classic / Volume / Full Set).
- Prices stored as **minor PHP** (`major × 100`).

## Public booking vs POS

- **POS** (`fetchCatalogItems`): shows price from `unit_price_minor`.
- **Booking** (`SalonBookingForm`): service dropdown shows **name · duration** only (no price).

## Your Perfect Choice session extras (not in xlsx)

Nine services seeded at **₱399 per session** via `SALON_YOUR_PERFECT_CHOICE_SESSION_EXTRAS` in catalog TS and migration **m28** (Lipo Cavitation, Slimming Ion, Slimming Bed, Acne Laser, Diamond Peel, Bleaching Mask, Bleaching Scrub, Galvanic, LED Face Mask).