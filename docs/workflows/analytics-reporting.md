# Analytics & reporting (Phase 6)

## UI

- **Dashboard** (`/internal`) — month-to-date net sales, collections, appointments when `reports.branch` is granted.
- **Branch reports** (`/internal/reports`) — full KPI grid for the active branch and date range.
- **Owner consolidated** (`/internal/reports/owner`) — org totals + branch table; optional profit block with `reports.owner_profit`.

## Server

RPCs in migration `20251213220000_m21_analytics.sql`:

- `my_capabilities()` — UI gating (navigation only; not authorization).
- `report_branch_kpis(branch_id, from, to)`
- `report_owner_kpis(from, to, include_profit)`

Definitions: `docs/analytics/kpi-dictionary.md`.

## Limitations

- COGS and gross profit are **not** computed (no unit cost on catalog).
- Operating result is `net sales − expenses − payroll` when profit capability is on.
- Deposits / PayMongo balances are out of scope until payment integration ships.