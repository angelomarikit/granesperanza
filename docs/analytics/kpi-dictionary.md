# KPI dictionary (Phase 6)

All money values are **integer PHP centavos** (`*_minor`). Periods use **inclusive calendar dates** (`from`…`to`) in UTC unless noted.

## Financial (all branches)

| Key | Definition | Period basis | Status filter |
|-----|------------|--------------|---------------|
| `gross_sales_minor` | Sum of `sales.total_minor` | `sales.posted_at` | `status = posted` |
| `discounts_minor` | Sum of `sales.discount_minor` | `posted_at` | posted |
| `refunds_minor` | Sum of `sale_refunds.total_refunded_minor` | `sale_refunds.created_at` | — |
| `net_sales_minor` | `gross_sales_minor − refunds_minor` | Mixed (see above) | posted sales |
| `collections_minor` | Sum of `payments.amount_minor` on posted sales | `payments.created_at` | posted parent sale |
| `expenses_minor` | Sum of `expenses.amount_minor` | `expense_date` | — |

## Owner profit only (`reports.owner_profit`)

| Key | Definition |
|-----|------------|
| `payroll_net_minor` | Sum of `payroll_lines.net_minor` for runs with `status ∈ {approved, paid}` whose pay period **overlaps** the report period |
| `operating_result_minor` | `net_sales_minor − expenses_minor − payroll_net_minor` (excludes COGS) |

## Unavailable (explicit)

| Key | Reason |
|-----|--------|
| `cogs_minor` | No unit cost on `catalog_items` |
| `gross_profit_minor` | Depends on COGS |

## Salon / clinic

| Key | Definition |
|-----|------------|
| `appointments_total` | Appointments with `start_at` in period, excluding `cancelled` |
| `appointments_completed` | Subset with `status = completed` |
| `appointment_completion_rate` | `completed / total` (null if total = 0) |

## Reception & events

| Key | Definition |
|-----|------------|
| `reception_inquiries` | Inquiries **created** in period |
| `reception_converted` | Inquiries with `status ∈ {reserved, settled}` created in period |
| `inquiry_conversion_rate` | `converted / inquiries` |

## Hotel

| Key | Definition |
|-----|------------|
| `hotel_occupied_room_nights` | Room-nights from stays `confirmed | checked_in | checked_out` overlapping period |
| `hotel_available_room_nights` | Count of rooms (`available \| occupied`) × days in period |
| `hotel_occupancy_rate` | `occupied / available` |

## Commerce hygiene

| Key | Definition |
|-----|------------|
| `low_stock_skus` | Active inventory-tracked SKUs with on-hand &lt; 3 |
| `repeat_customers` | Customers with more than one posted sale in period |

## API

- Branch scope: `report_branch_kpis(branch_id, from, to)` — requires `reports.branch` (or owner report capabilities) and branch access.
- Organization scope: `report_owner_kpis(from, to, include_profit)` — requires `reports.owner_consolidated`; profit block requires `reports.owner_profit` and `include_profit = true`.