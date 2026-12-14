# ADR 003: Phase 8 scope — operations maturity without payments

## Status

Proposed (2025-12-13)

## Context

Phases 0–7 delivered a releasable v0.1: branch-scoped internal OS, public booking, analytics, and QA gate. The project contract still requires staff administration, fuller domain workflows (commissions, quotes, hotel lifecycle), reconciled gross profit when costs exist, and exports that respect the same permissions as reports.

PayMongo and notifications were explicitly deferred at Phase 7.

## Decision

**Phase 8** will focus on **operations maturity and domain completion**:

1. Membership administration via audited RPCs (not dashboard SQL).
2. Sales history and branch-scoped exports aligned with `reports.branch` / owner consolidated.
3. UI completion for salon completion, reception quote/reservation, and hotel check-in/out.
4. `unit_cost_minor` on catalog and COGS-aware KPIs.

Payment collection, email delivery, and external automation APIs are **Phase 9**, not Phase 8.

## Consequences

### Positive

- Production teams can onboard staff and review sales without database access.
- Owner gross profit becomes meaningful when costs are maintained.
- Domain modules match reference diagrams in `docs/reference/`.

### Negative

- Additional migrations (M22–M26) require staging dry runs.
- Export and admin features increase audit surface — must log privileged actions.

### Neutral

- Commission and folio remain **manual entry** until POS–folio linking is scoped in Phase 9.

## Compliance

- Aligns with `docs/PROJECT_CONTRACT.md` §Shared modules and §Domain workflows.
- Does not violate `AGENTS.md` guardrails (server-derived scope, default deny).

## References

- `docs/architecture/phases/phase-8-operations-maturity.md`
- `docs/architecture/phase-8-backlog.md`
- `docs/qa/release-gate.md` (v0.1 baseline)