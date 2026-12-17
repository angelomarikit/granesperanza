# Gran Esperanza Business OS — mandatory project instructions

## Product
One organization, three business divisions, four operational units: Salon & Clinic (Gran Esperanza and SM branches), Reception & Events, Hotel. Owner sees consolidated and drill-down performance; employees see only authorized business/branch records and actions. Public site offers three distinct booking journeys.

## Stack
Preserve existing repository conventions. Target React, TypeScript, Tailwind CSS, Supabase Auth/Postgres/RLS/Realtime/Edge Functions, Vercel. Inspect existing code, migrations and dependencies before modifying. Never introduce a new framework or rewrite working modules without approval.

## Agent routing
Read the relevant file in `agents/` before work:
- `01-architecture-orchestrator.md` — system contracts, boundaries, sequencing
- `02-design-system-agent.md` — visual and interaction standards
- `03-database-security-agent.md` — data, migrations, access policies
- `04-business-operations-agent.md` — workflows and domain invariants
- `05-frontend-implementation-agent.md` — UI and integration
- `06-booking-integration-agent.md` — public journeys and external integrations
- `07-analytics-reporting-agent.md` — owner KPIs and reconciliation
- `08-qa-audit-deployment-agent.md` — independent release gate

These are instruction profiles, not automatically running processes. Invoke them explicitly when needed. All agents must read this file and `docs/PROJECT_CONTRACT.md`. Architecture, design, database and audit are governing roles; unresolved conflicts must be escalated to the project owner. Never silently overwrite existing instructions.

## Division operational UI
Before building or redesigning division-specific modules (POS, hotel PMS, salon calendar, reception events, etc.), read `docs/design/division-operational-ui.md` together with the Design and Business Operations agent profiles. Apply the correct division profile (layout emphasis, actions, tokens) without requiring the owner to supply per-page visual micro-specs when contracts already define the workflow.

## Execution protocol
1. Inspect existing implementation; identify affected modules and risks.
2. State scoped plan, acceptance criteria, required schema changes and dependency contracts.
3. Approve architecture/data/design contracts before implementation; use existing components.
4. Implement a vertical slice through database, permissions, UI and testing. Avoid parallel edits to the same files or migrations.
5. Review by audit profile; resolve blocking findings; report evidence and remaining limitations.
6. Do not deploy or execute production migrations without explicit authorization.

## Universal guardrails
No fake production data, frontend-only authorization, exposed service keys, destructive migrations, unverified financial totals, concealed errors, or broad cross-branch reads. Server derives scope from authenticated memberships; never trust client-provided scope alone. Default deny. No credentials or customer data in logs. All privileged actions audited. Preserve working behavior.