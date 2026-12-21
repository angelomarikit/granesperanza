# Salon & Wellness pricelist catalog

## Source

Owner spreadsheet: **GRAN ESPERANZA - PRICELIST & SERVICES.xlsx**, sheet **CLINIC** (not HOTEL).

Canonical generated list:

- [`src/domains/salon/data/salon-pricelist-catalog.ts`](../../src/domains/salon/data/salon-pricelist-catalog.ts) — 52 priced services (v1)
- Seed migration: [`supabase/migrations/20251221110000_m27_salon_pricelist_seed.sql`](../../supabase/migrations/20251221110000_m27_salon_pricelist_seed.sql)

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

## Pending (no price in spreadsheet)

Waiting on owner prices before seeding (`SALON_PRICELIST_PENDING_SKUS` in catalog TS):

1. Lipo Cavitation  
2. Slimming Ion  
3. Slimming Bed  
4. Acne Laser  
5. Diamond Peel  
6. Bleaching Mask  
7. Bleaching Scrub  
8. Galvanic  
9. LED Face Mask  

Ship as **m28** (or extend catalog + re-run generator) when prices are provided.