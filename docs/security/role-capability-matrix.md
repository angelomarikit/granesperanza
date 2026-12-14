# Role and capability matrix (Phase 1)

Branch access follows `docs/reference/permission.PNG`. Capabilities gate **actions**; memberships gate **branch rows**.

## Branch access by role template

| Role code | Salon Main | Salon SM | Reception | Hotel |
|-----------|------------|----------|-----------|-------|
| `owner` | ✓ | ✓ | ✓ | ✓ |
| `salon_general_manager` | ✓ | ✓ | — | — |
| `branch_manager` / `branch_staff` / `cashier` | Assigned branch only | Assigned branch only | Assigned branch only | Assigned branch only |
| `customer` | — (bookings only, Phase 5) | — | — | — |

Employees with multiple branches hold **one membership row per branch** (e.g. salon GM → two rows).

## Capability catalog

| Capability | Owner | Salon GM | Branch roles |
|------------|-------|----------|--------------|
| `module.dashboard.view` | ✓ | ✓ | ✓ |
| `module.pos.use` | ✓ | ✓ | ✓ |
| `module.catalog.manage` | ✓ | ✓ | — |
| `module.inventory.manage` | ✓ | ✓ | — |
| `module.customers.manage` | ✓ | ✓ | ✓ |
| `module.calendar.manage` | ✓ | ✓ | ✓ |
| `module.expenses.manage` | ✓ | ✓ | — |
| `module.attendance.manage` | ✓ | ✓ | — |
| `payroll.view` | ✓ | — | — |
| `payroll.approve` | ✓ | — | — |
| `reports.branch` | ✓ | ✓ | — |
| `reports.owner_consolidated` | ✓ | — | — |
| `reports.owner_profit` | ✓ | — | — |
| `admin.branches.manage` | ✓ | — | — |
| `admin.staff.manage` | ✓ | ✓ | — |
| `clinical.notes.view` | ✓ | — | — |

Privileged capabilities (`payroll.*`, `reports.owner_profit`, `clinical.notes.view`) must be enforced in RLS/RPC on every future table, not only in navigation.

## SQL enforcement (Phase 1)

- `can_access_branch(branch_id)` — row visibility for branch-scoped entities.
- `has_org_wide_access(organization_id)` — owner org-wide reads.
- `has_capability(code)` — action checks for UI and future RPCs.

## QA personas (Phase 1+)

Create in staging: owner, salon GM (2 memberships), salon main staff, salon SM staff, reception manager/staff, hotel manager/staff, customer, anonymous.