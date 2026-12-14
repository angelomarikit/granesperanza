# Attendance, expenses, payroll (Phase 3)

## Attendance

- One row per **staff user × branch × work date**.
- Managed with `module.attendance.manage` (RLS on `attendance_records`).
- Status: `present`, `absent`, `leave`, `half_day`.

## Expenses

- Branch-scoped operating expenses in **minor PHP units**.
- Requires `module.expenses.manage`.

## Payroll

- **Draft** runs: lines can be added while `status = draft` (`payroll.view`).
- **Approve**: `approve_payroll_run` RPC requires `payroll.approve`; freezes run as `approved` and writes `audit_log`.
- No statutory tax/SSS automation in Phase 3 — amounts are owner-entered snapshots per line.

## Calendar view

Read-only branch calendar lists attendance and expense dates for the selected month (Asia/Manila display).