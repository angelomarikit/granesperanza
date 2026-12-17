# Design implementation status (vs mockups)

**Updated:** after owner reference mockups (olive / ivory brand).

## Shipped in code

| Area | Status | Notes |
|------|--------|--------|
| Brand tokens | Done | `docs/design/brand-approved.md`, `src/index.css` |
| Typography | Done | Playfair (public/headings) + Inter via `index.html` |
| Public home | Done | Hero photo, 3 journey cards, branch strip, espresso footer |
| Public booking | Done | Ivory forms, olive CTAs; live Supabase RPCs |
| Internal shell | Done | 240px sidebar, collapse, Lucide nav, mobile drawer |
| Owner overview | Partial | KPI row, Recharts branch bar chart, unit table; **real** `report_owner_kpis` data |
| Branch overview | Partial | `KpiStatCard` + live branch KPIs when permitted |

## Not complete (mockup fidelity)

| Mockup screen | Gap |
|---------------|-----|
| Salon POS grid | Division-themed POS shipped (salon / reception / **hotel** profiles); category grid & photos still mockup gap |
| Reception week calendar | No venue Gantt; use `ReceptionEventsPage` list |
| Hotel room timeline | No horizontal availability chart; use `HotelStaysPage` |
| Owner daily area chart | Requires daily revenue RPC (Phase 8) — called out on screen |
| Notifications | Bell is UI-only; no backend |
| Journey card photos | Events/hotel use gradients until approved assets added to `public/brand/` |
| Deposits / inquiry pipeline UI | Data exists in DB; pipeline UI not rebuilt to mock |

## QA rule

Do not mark POS/calendar/timeline mockups as “done” until those routes match layout **and** stay on real Supabase data with RLS unchanged.