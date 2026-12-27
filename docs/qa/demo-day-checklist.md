# Demo day checklist (Dec 2026)

Use with [`regression-matrix.md`](./regression-matrix.md). Mark Pass/Fail while rehearsing.

## Before you open the app

- [ ] `npm run build` passes (or deploy matches latest `main`).
- [ ] Remote DB: `supabase db push` applied through **m28** (salon pricelist + optional staff + YPC extras). At minimum for today’s salon/hotel/POS demo:
  - m26 — public salon booking without therapist
  - m27 — salon pricelist (52 rows × 2 branches)
  - m28 — nine ₱399/session YPC services
  - m25 — POS expense **record** for cashiers (if showing Expenses tab)
- [ ] Staff who demo **re-login** after migrations so `my_capabilities` refreshes.
- [ ] `.env.local` / Vercel: `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` set.

## Public site (no login)

| Step | Action | Expected |
|------|--------|----------|
| P1 | Home → **Book Now** → Salon & Wellness | Modal form; **no therapist** field |
| P2 | Service dropdown | Many services; **name · duration only** (no ₱) |
| P3 | Submit test appointment (real email) | Success or clear RPC error (rate limit after many tries) |
| P4 | Reception + Hotel journeys | Forms load; hotel availability returns rows if rooms seeded |

## Salon branch (internal)

| Step | Action | Expected |
|------|--------|----------|
| S1 | Workspace **Salon Main** or **SM** → **POS** | Catalog shows pricelist with **prices** |
| S2 | **POS → Expenses** tab | Register loads if role has `module.expenses.record` |
| S3 | **Appointments** | Staff can assign therapist; calendar shows **Unassigned** for online bookings |
| S4 | **Overview** | KPIs load (sales/expenses may be empty — not an error) |

## Hotel branch (internal)

| Step | Action | Expected |
|------|--------|----------|
| H1 | **Room allocation** | 14 rooms; check-in guest on one room |
| H2 | **POS → Checkout** | In-house guest list; **Post to folio** |
| H3 | **View folio** from POS or room panel | Line items after charge |
| H4 | **Rooms & stays** | Page loads (no white screen) |
| H5 | Walk-in mode on POS | Cash/card completes sale |

## Known “not today” UI (safe to explain)

- Room panel: **Extend stay**, **Guest count**, **Maintenance ticket** buttons are disabled (coming soon).
- Allocation: some secondary actions disabled by design.

## If something fails

| Symptom | Likely fix |
|---------|------------|
| Empty salon services on public book | Run m27/m28; confirm `bookable_online` services on branch |
| “staff not available” on old build | Run m26; booking must not require therapist |
| POS Expenses forbidden | Run m25; cashier re-login |
| Folio post fails | Guest must be **checked in**; open folio on stay |
| Cross-branch data in UI | Wrong workspace — switch branch in shell |