# Phase 7 implementation audit

**Auditor profile:** Agent 08 (QA / deployment)  
**Scope:** Phases 0–6 codebase, remote-linked Supabase, **no PayMongo**  
**Date:** 2025-12-13

## Executive summary

The modular monolith matches the project contract for branch-scoped access, atomic RPCs for money/stock/booking, and anon-safe public booking. **Release recommendation: GO** for internal + public booking MVP **after** completing the manual regression matrix in `regression-matrix.md` on staging or production with test personas.

PayMongo, email/SMS, COGS, and full commission/statutory payroll are **out of scope** for this gate (documented gaps, not disguised as zero).

## Automated evidence

| Command | Result (Phase 7) |
|---------|------------------|
| `npm run typecheck` | Required pass |
| `npm run lint` | Required pass (existing react-refresh warnings only) |
| `npm run test` | Unit tests (`vitest`) for money + report period helpers |
| `npm run build` | Required pass |
| `npm run db:test` | pgTAP when Docker available; see `docs/database.md` |

## Severity-ranked findings

### Critical

_None identified in static review._ Direct table writes for sales/checkout remain RPC-gated; public booking uses dedicated anon RPCs (not staff RPCs).

### High

| ID | Finding | Evidence | Remediation |
|----|---------|----------|-------------|
| H1 | No browser E2E suite | Only pgTAP + unit tests | Manual regression matrix + periodic E2E backlog |
| H2 | Production migrations are irreversible without forward fix | `supabase db push --remote` | Backup + migration list before push; see `release-gate.md` |

### Medium

| ID | Finding | Evidence | Remediation |
|----|---------|----------|-------------|
| M1 | Sidebar showed modules staff cannot use (RLS denied anyway) | Nav listed payroll/expenses/catalog for all roles | **Fixed Phase 7:** capability-filtered nav |
| M2 | `db:test --remote` still requires Docker on CI runner | CLI `DockerRunError` on Windows | Run pgTAP on GitHub Actions (ubuntu + Docker) when enabled |
| M3 | Analytics `operating_result` excludes COGS | `kpi-dictionary.md` | Accept until unit cost column exists |
| M4 | Hotel/salon deposits not collected online | Public copy + no payment Edge Functions | Accept; PayMongo explicitly excluded |

### Low

| ID | Finding | Notes |
|----|---------|-------|
| L1 | Bundle size > 500 kB | Vite warning; code-split later |
| L2 | `public_booking_log` RLS with no policies | Intentional default-deny; only security definer RPCs write |
| L3 | Design reference page still labeled Phase 1 | Cosmetic |

## Security checks performed

- [x] Internal routes wrapped in `RequireAuth`
- [x] Scope helpers (`can_access_branch`, `has_capability`, `has_org_wide_access`) in SQL
- [x] Report RPCs assert capabilities server-side
- [x] No service role key in client bundle (`.env.example` server-only keys)
- [x] Public RPCs grant limited fields (no full profile/schedule export)

## Remaining risks (accepted for v0.1)

- Staging not mandatory if owner tests on production with seeded test users only
- Webhook/payment replay tests N/A without PayMongo
- Commission lines and clinical notes tables exist; UI/workflows may be partial — verify per branch before relying on them financially

## Retest after Phase 7 fixes

- Confirm branch staff no longer see Payroll / Expenses / Catalog in sidebar
- Run `npm run verify` locally and in CI