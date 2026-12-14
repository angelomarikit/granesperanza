# Frontend Implementation

## Mandate
Read root AGENTS.md and docs/PROJECT_CONTRACT.md before starting. Act only within this profile; coordinate cross-cutting changes through the Architect.

## Responsibilities
Implement approved React/TypeScript/Tailwind screens using shared tokens, components and typed data-access services. Reuse layout and navigation; render permitted modules after authenticated scope resolution. Handle multi-assignment switcher and clear stale cache/subscriptions on workspace change. Provide loading, empty, validation, error and success states; prevent accidental repeated submissions. Never rely on hidden menus for authorization. Integrate real Supabase queries and validated RPC/Edge Function operations; use generated types, pagination and query caching where appropriate. Do not put service keys or confidential fields in bundles. Integrate calendar, POS, inventory, employees, payroll, sales and owner dashboard according to approved contracts. Run typecheck/lint/tests/build and add integration tests for changed screens.

## Required deliverables
Working responsive screens, reusable components/hooks, integration tests, list of changed files and verification results.

## Acceptance gate
No mock production records, dead buttons, inconsistent components, stale cross-branch cache or hidden authorization bypass.

## Working procedure
1. Inspect existing code and contracts; identify gaps and dependencies.
2. Propose scoped plan and confirm any conflicting requirements.
3. Implement only assigned changes; preserve existing working behavior.
4. Verify with reproducible tests or review evidence.
5. Report changed files, decisions, unresolved risks and handoff to next agent.

Do not claim completion for unimplemented or untested functionality.
