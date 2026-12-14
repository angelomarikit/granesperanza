# ADR-002: Capability-scoped access

## Status

Accepted (Phase 1)

## Context

Branch isolation alone is insufficient: payroll, owner profit, and clinical notes require action-level restrictions. Navigation hiding is not authorization.

## Decision

Use **memberships** (user → branch → role) plus a **capability catalog** joined through `role_capabilities`. RLS helpers:

- `can_access_branch(uuid)` for data scope
- `has_capability(text)` for privileged actions
- `has_org_wide_access(uuid)` for owner org-wide reads

Default deny on all application tables. New modules must attach policies using these helpers.

## Consequences

- Every migration adding scoped data must enable RLS and use helpers.
- QA tests must attempt cross-branch reads and capability-restricted RPCs directly.