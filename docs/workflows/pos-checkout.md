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