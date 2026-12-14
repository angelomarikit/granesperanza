# Staff access runbook

## Why “No workspace access” appears

Internal tools require **Supabase Auth** plus an **active row in `public.memberships`** for at least one branch (or **owner** role for org-wide access). Auth alone only creates `profiles`; without memberships, RLS returns zero branches.

## Provision demo accounts

```powershell
$env:DEMO_USER_PASSWORD='your-password'
npm run provision:staff
```

This runs Auth user upserts and `scripts/sql/provision-memberships-by-email.sql` on the **linked** remote project.

## Role → what they should see

| Role | Nav highlights | Capabilities (summary) |
|------|----------------|-------------------------|
| **owner** | All branches in workspace switcher; Reports; Catalog; Owner overview | All capabilities |
| **branch_staff** | Overview, POS, Customers, Calendar + division modules (Appointments / Events / Rooms) | POS, customers, calendar, dashboard |

Division modules:

- **Salon** (`salon_clinic`): Appointments
- **Reception** (`reception_events`): Event inquiries
- **Hotel** (`hotel`): Rooms & stays, Housekeeping

Server policies must still allow the action; navigation only hides links the role cannot use.

## Agent ownership (for changes)

| Concern | Profile in `agents/` |
|--------|-------------------------|
| Memberships, RLS, SQL provision | `03-database-security-agent.md` |
| Shell, nav, workspace UX | `05-frontend-implementation-agent.md` |
| Division workflows (hotel/salon/events) | `04-business-operations-agent.md` |
| Cross-cutting sequencing | `01-architecture-orchestrator.md` |
| Release verification | `08-qa-audit-deployment-agent.md` |

After provisioning, users should **sign out and sign in** so the branch list and capabilities reload.