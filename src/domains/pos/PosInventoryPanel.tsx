import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import type { CatalogItemRow } from '@/core/data/catalog'
import type { StockBalanceRow } from '@/core/data/inventory'
import { useCapabilities } from '@/core/hooks/useCapabilities'
import { Button } from '@/core/ui/Button'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'

export function PosInventoryPanel({
  catalog,
  balances,
  loading,
  onAdd,
  compactClassName,
}: {
  catalog: CatalogItemRow[]
  balances: StockBalanceRow[]
  loading?: boolean
  onAdd: (item: CatalogItemRow) => void
  compactClassName?: string
}) {
  const { has } = useCapabilities()
  const canManage = has('module.inventory.manage')

  const qtyByItem = useMemo(() => {
    const m = new Map<string, number>()
    for (const b of balances) m.set(b.catalog_item_id, b.quantity_on_hand)
    return m
  }, [balances])

  const products = useMemo(
    () => catalog.filter((i) => i.track_inventory && i.item_type !== 'service'),
    [catalog],
  )

  const retailServices = useMemo(
    () => catalog.filter((i) => i.item_type === 'service' && i.track_inventory),
    [catalog],
  )

  const rows = [...products, ...retailServices]

  return (
    <div className={cn('space-y-3', compactClassName)}>
      <p className="text-xs text-[var(--color-text-muted)]">
        Optional retail stock tied to catalog. Services without inventory tracking stay in the catalog list only.
      </p>
      {loading ? (
        <p className="text-sm text-[var(--color-text-muted)]">Loading stock…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          No inventory-tracked items. Enable &quot;track inventory&quot; on retail products in Catalog.
        </p>
      ) : (
        <ul className="max-h-52 space-y-2 overflow-y-auto">
          {rows.map((item) => {
            const qty = qtyByItem.get(item.id) ?? 0
            const low = qty < 3
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--hotel-border,var(--color-border))] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    <span className={cn('tabular-nums font-semibold', low && 'text-amber-800')}>
                      {qty} on hand
                    </span>
                    {' · '}
                    {formatMinorUnits(item.unit_price_minor)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 text-xs"
                  disabled={qty <= 0}
                  onClick={() => onAdd(item)}
                >
                  Add
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      {canManage ? (
        <Link
          to="/internal/inventory"
          className="inline-block text-xs font-semibold text-[var(--hotel-primary,var(--color-primary))] hover:underline"
        >
          Receive stock / adjustments →
        </Link>
      ) : (
        <p className="text-[11px] text-[var(--color-text-muted)]">
          Stock receive requires inventory permission — view counts here, sale deducts via checkout.
        </p>
      )}
    </div>
  )
}