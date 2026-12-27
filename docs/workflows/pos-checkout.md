# POS checkout (Phase 2)

## States

| Sale status | Meaning |
|-------------|---------|
| `posted` | Immutable sale; lines store price/name/sku snapshots |
| `voided` | Reserved; use refunds instead of silent delete |

## Flow

1. Staff with `module.pos.use` builds cart from branch `catalog_items`.
2. `checkout_sale` RPC validates branch, stock (if tracked), and writes `sales`, `sale_lines`, `payments`, `stock_ledger` in one transaction.
3. Optional `idempotency_key` prevents duplicate posts on retry.
4. `post_sale_refund` restores stock (when tracked) and records `sale_refunds` / `refund_lines` without deleting the original sale.

## Stock

- On-hand = `sum(stock_ledger.quantity_delta)` (`stock_balances` view).
- Receiving stock uses `receive_stock` (`module.inventory.manage`).

## Money

Amounts stored as **integer minor units** (e.g. centavos); display as PHP in UI.
## Line pricing (M29)

Salon, Reception, and Hotel POS share `PosCartLineEditor`. Each line shows the read-only catalog list price, an editable manual unit price in PHP, and a fixed discount for the whole line. The line total is `(unit price × quantity) − line discount`.

`checkout_sale` and `pos_charge_to_room` accept `catalog_item_id`, `quantity`, optional `unit_price_minor_override`, and optional `line_discount_minor`. Omitting the override or sending null uses the current catalog price. Overrides and discounts must be nonnegative whole centavos. A discount greater than the extended line price is rejected so that `sales.subtotal_minor − sales.discount_minor = sales.total_minor`.

`sale_lines.unit_price_minor` stores the charged unit price; the catalog price is unchanged. Sales with changed prices or discounts write `pos.sale.price_adjustment` to `audit_log`, including the original list price. Any staff member with `module.pos.use` in the branch may adjust prices.

Fully discounted or zero-price sales are supported. A zero-value walk-in sale records a zero payment to retain its payment method; folio charges still remove the payment row.

Apply `20251227000000_m29_pos_line_pricing.sql` before deploying the corresponding frontend, because earlier checkout functions ignore manual price overrides. If a rollback is needed, deploy the previous frontend first, then restore `checkout_sale` from M8 and `pos_charge_to_room` from M24 in a new forward migration. Keep the relaxed payment constraint if zero-value payments exist.

Database test: `supabase/tests/database/pos_line_pricing.test.sql` (transactional; can run directly with `psql`).
