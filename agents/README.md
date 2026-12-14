# Cursor agent profiles

Role prompts for Gran Esperanza Business OS. **Always read the repo root [`AGENTS.md`](../AGENTS.md) and [`docs/PROJECT_CONTRACT.md`](../docs/PROJECT_CONTRACT.md) first.**

| File | Role |
|------|------|
| `01-architecture-orchestrator.md` | System contracts, sequencing, ADRs |
| `02-design-system-agent.md` | Tokens, components, layout |
| `03-database-security-agent.md` | Schema, RLS, migrations |
| `04-business-operations-agent.md` | Domain rules and workflows |
| `05-frontend-implementation-agent.md` | React screens and data layer |
| `06-booking-integration-agent.md` | Public booking and integrations |
| `07-analytics-reporting-agent.md` | KPIs and reconciliation |
| `08-qa-audit-deployment-agent.md` | Independent release gate |

Example kickoff:

```text
Read AGENTS.md, docs/PROJECT_CONTRACT.md, and agents/03-database-security-agent.md.
Implement migration M1–M4 for organizations, branches, and memberships with RLS tests.
```

Run agents on separate branches if working in parallel; never edit the same migration or shared shell component concurrently.