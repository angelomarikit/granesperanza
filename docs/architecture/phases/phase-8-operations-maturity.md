# Phase 8 — Operations maturity & domain completion

**Status:** Planned (not started)  
**Precedes:** Optional Phase 9 (payments, notifications, automation)  
**Baseline:** Phase 7 release gate passed (`docs/qa/release-gate.md`); migrations **M1–M21** on remote.

## Purpose

Close the highest-impact gaps between **v0.1** and **daily operations**: owner/GM can administer staff, teams can see sales history and exports, salon/reception/hotel workflows reach contract-level completeness, and analytics can show **COGS-backed gross profit** where unit cost exists.

PayMongo remains **out of scope** for Phase 8 (see `docs/integrations/payments-deferred.md`).

## Goals

| # | Goal | Success signal |
|---|------|----------------|
| G1 | Staff access administrable without SQL | Owner/GM creates or updates `memberships` from UI; changes audited |
| G2 | Commerce traceability | Branch-scoped sales list + refund from history; export respects `reports.*` |
| G3 | Salon contract slice | Complete appointment → optional commission line in UI |
| G4 | Reception contract slice | Quote on inquiry → confirm reservation path usable end-to-end |
| G5 | Hotel contract slice | Check-in / check-out status flow; stay detail with deposit field visible |
| G6 | Reconciled gross profit | `unit_cost_minor` on catalog; KPI RPC includes COGS when data present |
| G7 | Regression extension | Matrix rows for Phase 8 features; pgTAP for new RPCs |

## Non-goals (Phase 8)

- PayMongo, card capture, webhooks
- Transactional email/SMS (stub hooks only if needed for future Phase 9)
- Full statutory payroll engine
- Clinical notes module (capability exists; content workflow deferred)
- n8n public API (design-only notes acceptable)
- Multi-organization SaaS

## Workstreams & agents

| Workstream | Lead agent | Depends on |
|------------|------------|------------|
| W1 Admin & memberships | 03 Database + 05 Frontend | M1–M4 memberships model |
| W2 Sales history & exports | 04 Operations + 07 Analytics | M7 sales, report RPCs |
| W3 Salon completions | 04 + 05 | M15, M18 `complete_appointment` |
| W4 Reception quotes/reservations | 04 + 05 | M16, M18 |
| W5 Hotel stay lifecycle | 04 + 05 | M17, M18 |
| W6 COGS & KPI update | 07 + 03 | M21 analytics |
| W7 QA extension | 08 | W1–W6 vertical slices |

## Migration plan (draft ordering)

| ID | Migration | Content |
|----|-----------|---------|
| **M22** | `catalog unit_cost_minor` | Nullable → required for `track_inventory` items when receiving COGS; update `_branch_kpi_core` COGS from `sale_lines` × snapshot cost |
| **M23** | `membership admin RPCs` | `upsert_membership`, `deactivate_membership`; RLS write policies; `audit_log` entries; `assert` `admin.staff.manage` + branch scope |
| **M24** | `export_branch_sales` | Security definer: paginated or date-bounded JSON/CSV fields matching branch report access; no cross-branch |
| **M25** | `hotel stay status RPCs` | `check_in_hotel_stay`, `check_out_hotel_stay` with capability + branch guards |
| **M26** | Phase 8 RLS | Any new tables/policies; export audit |

Apply on **staging** first; production only with owner approval (`AGENTS.md`).

## Routes (proposed)

| Route | Capability | Notes |
|-------|------------|--------|
| `/internal/admin/staff` | `admin.staff.manage` | List colleagues per branch; assign role |
| `/internal/sales` | `module.pos.use` | Posted sales for active branch |
| `/internal/salon/appointments` | existing | Add complete + commission panel |
| `/internal/reception/events` | existing | Quote + confirm UX |
| `/internal/hotel/stays` | existing | Check-in/out actions |

## Acceptance criteria (phase gate)

1. **Admin:** Salon GM can add `branch_staff` membership on Salon Main only; cannot assign `owner` role without org-wide capability.
2. **Exports:** Owner export for date range matches `report_branch_kpis.net_sales_minor` for same branch/period (±0).
3. **Salon:** Completing appointment creates `service_completions` row; commission optional; visible on owner report drilldown (future) or salon screen.
4. **Reception:** Inquiry → quote amount → `confirm_event_reservation` yields `event_reservations` row.
5. **Hotel:** Confirmed stay → checked in → checked out without overlap violations.
6. **COGS:** When all sold SKUs have unit cost, `gross_profit_minor` appears in KPI payload; else `unavailable` with reason.
7. **Security:** Cross-branch membership tamper fails; export denied without `reports.branch` or owner consolidated.
8. **CI:** `npm run verify` passes; new unit/pgTAP tests for export and membership RPCs.

## Sequencing (recommended sprints)

```text
Sprint 8A — W1 Admin (M23) + nav + audit smoke
Sprint 8B — W2 Sales history (M24) + export UI
Sprint 8C — W6 COGS (M22) + KPI dictionary v2
Sprint 8D — W3 Salon completion UI
Sprint 8E — W4 Reception quote/reservation UI
Sprint 8F — W5 Hotel check-in/out (M25)
Sprint 8G — W7 QA matrix v2 + release note v0.2
```

## Risks

| Risk | Mitigation |
|------|------------|
| Membership writes bypass RLS | RPC-only writes; no broad `insert on memberships` policy |
| Export leaks PII | Export columns explicit; customer fields gated by `module.customers.manage` |
| COGS backfill | Owner imports costs via catalog UI; KPI shows partial until complete |
| Hotel folio without POS link | Phase 8 shows deposit_minor + manual notes; folio charges Phase 9+ |

## Handoff

When Phase 8 is approved for implementation, start with **M23 + Staff admin UI** (unblocks every branch’s real users). Update `README.md` phase line and `dependency-map.md` when Sprint 8A ships.