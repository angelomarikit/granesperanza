# ADR-001: Modular monolith on Supabase

## Status

Accepted (Phase 0)

## Context

Gran Esperanza operates one organization with three business divisions and four branch workspaces. Staff need branch-isolated access; the owner needs consolidated reporting. The project contract requires shared POS, inventory, and customer modules without duplicate apps per branch.

## Decision

Build a single React/TypeScript web application (internal + public routes) deployed on Vercel, backed by one Supabase project (Postgres, Auth, RLS, Storage, Realtime, Edge Functions).

Application code is organized as a modular monolith under `src/` (`core`, `domains`, `public`, `analytics`, `integrations`). Authorization scope is enforced in Postgres RLS and server-side operations; the client never trusts user-supplied `branch_id` alone.

## Consequences

- **Positive:** One migration stream, shared components, reconciled reporting across branches.
- **Negative:** Strict RLS and migration discipline required; hot spots must be indexed and tested for concurrency.
- **Follow-ups:** Capability-based permissions (ADR-002, Phase 1), typed data-access layer, generated DB types after migrations.