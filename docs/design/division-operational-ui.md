# Division operational UI

Companion to [`ux-spec.md`](ux-spec.md) and [`PROJECT_CONTRACT.md`](../PROJECT_CONTRACT.md).

## Principle

**One shell, one component library, three operational personalities.**

The contract says *unique workflows, not unique visual systems*. That means:

- Shared: sidebar, `Button`, `Input`, tables, toasts, auth, tokens as **roles** (primary, surface, border, muted text).
- Distinct per division: page framing, primary actions, density, and **workflow-first layout** (what appears first on screen).

Owners should not need to specify typography and hex codes per page. Agents derive treatment from **division + module** using this doc and `agents/02-design-system-agent.md` + `agents/04-business-operations-agent.md`.

## Division profiles

| Division | `branch.division` | Tone | Primary use |
|----------|-------------------|------|-------------|
| Salon & Clinic | `salon_clinic` | Olive / ivory internal brand | Service retail, walk-in customer, appointments tie-in |
| Reception & Events | `reception_events` | Espresso + champagne accent | Event packages, deposits, venue add-ons |
| Hotel | `hotel` | Monochrome gold & white — [`hotel-gold-monochrome.md`](hotel-gold-monochrome.md), `data-workspace-theme="hotel"` + `data-hotel-ops` | Guest folio, charge-to-room, in-house retail |

## Module rules (apply without extra owner spec)

### POS (`/internal/pos`)

| Division | Header | Payment emphasis | Secondary |
|----------|--------|------------------|-----------|
| **Hotel** | Dark ops header, tabular totals | **Charge to room** (occupied stays grid), then cash/card | Link to Room Management |
| **Salon** | Compact olive ops bar | Cash/card; optional charge-to-room when hotel stays exist | Customer, service duration on catalog lines |
| **Reception** | Espresso ops bar | Cash/card/transfer for event settlement | Customer required for named events |

**All divisions — POS lower row (live Supabase):**

- **Client database** — search, select for sale, quick create (`customers`).
- **Inventory (optional)** — tracked SKUs + on-hand from `stock_balances`; services without tracking stay in catalog only.
- **Expenses tab** — `/internal/pos/expenses` per branch/division (salon, reception, hotel), same `expenses` table + division categories.

Implementation: `src/domains/pos/pos-division-config.ts` + `PosPage.tsx`.

### Hotel PMS

- Room allocation, housekeeping, folio: always `data-hotel-ops`, door-plate grid, folio panel (see room allocation module).

### Calendar

- Salon: appointment status chips (existing).
- Reception: inquiries/events list until Gantt ships.
- Hotel: stays tied to allocation board, not generic calendar only.

### Dashboard / reports

- KPI labels and charts already branch by division in analytics; keep aligned with division vocabulary.

## Agent workflow (mandatory before UI work)

1. **Architect** — confirm module fits one POS/catalog/sales pipeline (no duplicate apps).
2. **Design** — pick division profile + screen states from ux-spec checklist.
3. **Operations** — list primary user action in &lt;3 clicks for that division.
4. **Frontend** — implement with shared components + division config; no one-off hex outside profile tokens.
5. **QA** — verify branch switch changes skin and permitted actions; no cross-branch data.

## Adding a new internal screen

1. Identify division(s) that use the screen.
2. If all divisions share it (e.g. Customers), use default internal chrome.
3. If workflow is division-specific (POS, allocation, appointments), **branch on `activeBranch.division`** and apply the profile table above.
4. Update this doc in the same PR when introducing a new profile row.

## Review gate

Reject merges that add a fourth generic white-card internal page for a division-specific workflow when a profile already exists.