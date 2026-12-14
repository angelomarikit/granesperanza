# Manual regression matrix

Execute before each production release. Mark **Pass / Fail / N/A** and note account used.

## Personas (staging or dedicated test users)

| Persona | Role seed | Branches |
|---------|-----------|----------|
| Owner | `owner` | All |
| Salon GM | `salon_general_manager` | Main + SM |
| Salon staff | `branch_staff` | `salon_main` only |
| SM staff | `branch_staff` | `salon_sm` only |
| Cashier | `cashier` | One branch |
| Anonymous | — | Public site |
| Customer | `customer` | No internal |

Create via Supabase Auth + `memberships` rows matching `docs/security/role-capability-matrix.md`.

## Cross-cutting

| # | Scenario | Owner | Salon staff | Anon |
|---|----------|-------|-------------|------|
| X1 | Sign in / sign out | | | N/A |
| X2 | Workspace switcher only lists assigned branches | | | N/A |
| X3 | Tamper `branch_id` in client request → denied (network 4xx / RLS) | | | N/A |
| X4 | Sidebar hides modules without capability | | | N/A |

## Commerce (Phase 2)

| # | Scenario | Steps | Expected |
|---|----------|-------|----------|
| C1 | Receive stock | Inventory → receive | Ledger + balance increase |
| C2 | POS checkout | POS → post sale | Sale posted, stock decremented if tracked |
| C3 | Refund | POS/history refund partial | Refund row; stock reversal if applicable |
| C4 | Cross-branch catalog read | Staff A queries branch B catalog via API | Denied |

## Operations (Phase 3)

| # | Scenario | Expected |
|---|----------|----------|
| O1 | Attendance entry | Row on branch |
| O2 | Expense (GM) | Visible on branch reports expense total |
| O3 | Payroll draft + approve (owner) | Status `approved`; owner profit report includes net payroll when toggled |
| O4 | Non-owner opens payroll page via URL | Empty/denied by RLS |

## Domains (Phase 4)

| # | Scenario | Expected |
|---|----------|----------|
| D1 | Salon appointment overlap | Second booking same staff/time fails |
| D2 | Reception inquiry → quote flow | Status transitions |
| D3 | Hotel double booking same room/dates | Second stay fails |
| D4 | Division nav | Hotel branch shows stays, not salon appointments |

## Public booking (Phase 5)

| # | Scenario | Expected |
|---|----------|----------|
| P1 | Salon book (logged out) | Appointment row + customer |
| P2 | Reception inquiry | `event_inquiries` inquiry status |
| P3 | Hotel book | Stay confirmed if rooms exist |
| P4 | Rate limit | 16+ submissions/hour/email blocked |

## Analytics (Phase 6)

| # | Scenario | Expected |
|---|----------|----------|
| A1 | Branch report net sales | Matches sum of posted sales − refunds in range |
| A2 | Owner consolidated | All four branches listed for owner |
| A3 | Salon GM owner page | Access denied message |
| A4 | COGS line | Shown as unavailable, not ₱0.00 |

## Accessibility / responsive (sample)

| # | Check |
|---|-------|
| R1 | Keyboard reach staff login + primary form fields |
| R2 | Mobile: public landing three cards readable |
| R3 | Focus ring visible on buttons (design tokens) |