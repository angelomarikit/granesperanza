import { Minus, Plus } from 'lucide-react'
import { useId, type Dispatch, type SetStateAction } from 'react'

import { Input } from '@/core/ui/Input'
import {
  adjustPosCartQuantity,
  minorToInput,
  posCartSummary,
  posLinePricing,
  setPosCartPrice,
  type PosCartLine,
} from '@/domains/pos/pos-cart'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'

const muted =
  'text-[var(--hotel-text-muted,var(--ops-text-muted,var(--color-text-muted)))]'
const border =
  'border-[var(--hotel-border,var(--ops-border,var(--color-border)))]'

export function PosCartLineEditor({
  cart,
  onChange,
  disabled = false,
}: {
  cart: PosCartLine[]
  onChange: Dispatch<SetStateAction<PosCartLine[]>>
  disabled?: boolean
}) {
  const summary = posCartSummary(cart)

  function update(id: string, change: (line: PosCartLine) => PosCartLine) {
    onChange((prev) => prev.map((line) => (line.catalog.id === id ? change(line) : line)))
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3" aria-label="Cart lines">
      <ul className="space-y-3">
        {cart.map((line) => (
          <CartLineRow
            key={line.catalog.id}
            line={line}
            onAdjust={(delta) =>
              onChange((prev) => adjustPosCartQuantity(prev, line.catalog.id, delta))
            }
            onRemove={() =>
              onChange((prev) => prev.filter((l) => l.catalog.id !== line.catalog.id))
            }
            onPrice={(field, value) =>
              update(line.catalog.id, (l) => setPosCartPrice(l, field, value))
            }
          />
        ))}
      </ul>
      <div className={cn('space-y-1 border-t pt-3 text-sm', border)}>
        <div className="flex justify-between gap-3">
          <span className={muted}>Subtotal</span>
          <span className="tabular-nums">
            {summary.valid ? formatMinorUnits(summary.subtotal) : '—'}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span className={muted}>Discounts</span>
          <span className="tabular-nums">
            {summary.valid ? formatMinorUnits(summary.discount) : '—'}
          </span>
        </div>
        {!summary.valid ? (
          <p role="alert" className="text-sm text-[var(--color-danger)]">
            {cart.some((line) => posLinePricing(line).total === null)
              ? 'Correct the invalid prices or discounts before checkout.'
              : 'The cart total is too large.'}
          </p>
        ) : null}
      </div>
    </fieldset>
  )
}

function CartLineRow({
  line,
  onAdjust,
  onRemove,
  onPrice,
}: {
  line: PosCartLine
  onAdjust: (delta: number) => void
  onRemove: () => void
  onPrice: (field: 'manualPriceInput' | 'discountInput', value: string) => void
}) {
  const id = useId()
  const pricing = posLinePricing(line)
  const name = line.catalog.name
  const quantityButton = cn(
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hotel-primary,var(--color-primary))] disabled:opacity-50',
    border,
  )
  const inputClass =
    'tabular-nums border-[var(--hotel-border,var(--ops-border,var(--color-border)))] focus-visible:ring-[var(--hotel-primary,var(--color-primary))]'

  return (
    <li className={cn('space-y-3 rounded-lg border p-3 text-sm', border)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 flex-1 basis-28 break-words font-medium">{name}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={quantityButton}
            onClick={() => onAdjust(-1)}
            aria-label={`Decrease quantity of ${name}`}
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="w-8 text-center tabular-nums" aria-label={`Quantity of ${name}`}>
            {line.quantity}
          </span>
          <button
            type="button"
            className={quantityButton}
            onClick={() => onAdjust(1)}
            aria-label={`Increase quantity of ${name}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${name}`}
            className={cn(
              'ml-1 rounded px-2 py-2 text-xs font-semibold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hotel-primary,var(--color-primary))]',
              muted,
            )}
          >
            Remove
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          id={`${id}-price`}
          label="Manual price (₱)"
          aria-label={`Manual price (₱) for ${name}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={line.manualPriceInput}
          onChange={(e) => onPrice('manualPriceInput', e.target.value)}
          error={pricing.priceError}
          className={cn(inputClass, pricing.priceError && '!border-[var(--color-danger)]')}
        />
        <Input
          id={`${id}-discount`}
          label="Line discount (₱)"
          aria-label={`Line discount (₱) for ${name}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={line.discountInput}
          onChange={(e) => onPrice('discountInput', e.target.value)}
          error={pricing.discountError}
          className={cn(inputClass, pricing.discountError && '!border-[var(--color-danger)]')}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', muted)}>
          <span>
            List price{' '}
            <span className="tabular-nums">{formatMinorUnits(line.listPriceMinor)}</span>
          </span>
          {line.manualPriceInput !== minorToInput(line.listPriceMinor) &&
          (pricing.priceError || line.unitPriceMinor !== line.listPriceMinor) ? (
            <button
              type="button"
              className="rounded font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hotel-primary,var(--color-primary))]"
              onClick={() => onPrice('manualPriceInput', minorToInput(line.listPriceMinor))}
              aria-label={`Reset ${name} to list price`}
            >
              Reset to list price
            </button>
          ) : null}
        </div>
        <span className="font-semibold">
          Line total{' '}
          <span className="ml-1 tabular-nums">
            {pricing.total === null ? '—' : formatMinorUnits(pricing.total)}
          </span>
        </span>
      </div>
    </li>
  )
}
