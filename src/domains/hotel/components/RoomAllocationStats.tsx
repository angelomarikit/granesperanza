import type { AllocationStats } from '@/domains/hotel/hotel-allocation-types'

export function RoomAllocationStats({ stats }: { stats: AllocationStats }) {
  const occ = stats.occupancy_rate ?? 0

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {[
          { label: 'Total', value: stats.total_rooms },
          { label: 'Available', value: stats.available },
          { label: 'Occupied', value: stats.occupied },
          { label: 'Reserved', value: stats.reserved },
          { label: 'Cleaning', value: stats.cleaning },
          { label: 'Guests in-house', value: stats.checked_in_guests },
          { label: 'Arrivals today', value: stats.arrivals_today },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[10px] border border-[var(--color-border)] bg-white px-3 py-2.5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              {item.label}
            </p>
            <p className="mt-0.5 font-display text-xl font-semibold text-[var(--color-espresso)]">
              {item.value}
            </p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
          <div
            className="h-full bg-[#6b8f71] transition-all duration-500"
            style={{ width: `${Math.min(100, occ)}%` }}
          />
        </div>
        <span className="text-xs font-medium text-[var(--color-text-muted)]">{occ}% occupancy</span>
      </div>
    </div>
  )
}