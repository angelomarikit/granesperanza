import type { ChargeableStay } from '@/domains/hotel/hotel-allocation-types'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'

export function ChargeableRoomPicker({
  stays,
  value,
  onChange,
  loading,
}: {
  stays: ChargeableStay[]
  value: string
  onChange: (stayId: string) => void
  loading?: boolean
}) {
  if (loading) {
    return <p className="text-sm text-[var(--hotel-text-muted)]">Loading in-house rooms…</p>
  }

  if (stays.length === 0) {
    return (
      <p className="rounded-[8px] border border-dashed border-[var(--hotel-border)] bg-[var(--hotel-bg)] px-3 py-4 text-sm text-[var(--hotel-text-muted)]">
        No occupied rooms available to charge. Check guests in from Room Management first.
      </p>
    )
  }

  return (
    <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))]">
      {stays.map((s) => {
        const selected = value === s.stay_id
        return (
          <button
            key={s.stay_id}
            type="button"
            onClick={() => onChange(s.stay_id)}
            className={cn(
              'rounded-[8px] border px-2.5 py-2 text-left transition',
              selected
                ? 'border-[var(--hotel-primary)] bg-[var(--hotel-gold-light)] outline outline-2 outline-offset-1 outline-[var(--hotel-primary)]'
                : 'border-[var(--hotel-border)] bg-[var(--hotel-surface)] hover:border-[var(--hotel-primary-mid)]',
            )}
          >
            <p className="hotel-tabular text-lg font-semibold leading-none text-[var(--hotel-text)]">
              {s.room_number}
            </p>
            <p className="mt-1 truncate text-[11px] font-medium text-[var(--hotel-text)]">
              {s.guest_name}
            </p>
            <p className="mt-0.5 text-[10px] text-[var(--hotel-text-muted)]">
              Folio {formatMinorUnits(s.balance_minor)}
            </p>
          </button>
        )
      })}
    </div>
  )
}