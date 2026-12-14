# Phase 8 — prioritized backlog

Work items are **ready for sprint planning**. Each item should ship as a vertical slice (migration + RLS + data layer + UI + test evidence).

## P0 — Blockers for production operations

| ID | Item | Acceptance |
|----|------|------------|
| P8-001 | **M23** membership admin RPCs + audit | Owner can assign role to existing auth user by email; duplicate branch membership rejected |
| P8-002 | **Staff admin page** `/internal/admin/staff` | List memberships for accessible branches; create/deactivate |
| P8-003 | **Sales history page** `/internal/sales` | Posted sales for branch with lines; link to refund RPC |
| P8-004 | Sidebar + route guard for admin | `admin.staff.manage` required; direct URL denied without capability |

## P1 — Contract completeness

| ID | Item | Acceptance |
|----|------|------------|
| P8-010 | Salon **complete appointment** UI | Calls `complete_appointment`; optional commission minor |
| P8-011 | Reception **create quote** on inquiry | Inserts `event_quotes`; inquiry → `quoted` |
| P8-012 | Reception **confirm reservation** | Uses `confirm_event_reservation`; status `reserved` |
| P8-013 | Hotel **check-in / check-out** | M25 RPCs; status transitions; housekeeping task optional hook |
| P8-014 | Catalog **unit cost** field | GM can set `unit_cost_minor` on inventory SKUs |

## P2 — Reporting & exports

| ID | Item | Acceptance |
|----|------|------------|
| P8-020 | **M22** COGS in `_branch_kpi_core` | `cogs_minor`, `gross_profit_minor` when costs known |
| P8-021 | **M24** `export_branch_sales` RPC | Same scope as `report_branch_kpis`; rate limit optional |
| P8-022 | Export button on branch reports | Downloads CSV client-side from RPC JSON |
| P8-023 | Update `kpi-dictionary.md` v2 | Document COGS formula and sale_line cost snapshot (if added) |

## P3 — Quality & polish

| ID | Item | Acceptance |
|----|------|------------|
| P8-030 | pgTAP: membership RPC scope | Staff cannot upsert membership on alien branch |
| P8-031 | pgTAP: export denial | User without reports capability gets exception |
| P8-032 | Extend `regression-matrix.md` | Rows for admin, sales, completion, COGS |
| P8-033 | Calendar page shows cross-module events | Appointments + event dates + stay check-ins (read-only aggregate) |

## Deferred to Phase 9 (track separately)

| ID | Item |
|----|------|
| P9-001 | PayMongo deposits |
| P9-002 | Email/SMS booking confirmations |
| P9-003 | Guest folio charges linked to POS |
| P9-004 | n8n webhook API + API keys |
| P9-005 | Customer self-service portal |
| P9-006 | Playwright E2E in CI |

## Definition of done (per item)

- Migration reviewed by Agent 03 profile
- RLS default deny preserved
- No raw supabase calls in page components (use `src/core/data` or `src/domains`)
- `npm run verify` green
- Manual step noted in QA matrix if not automated