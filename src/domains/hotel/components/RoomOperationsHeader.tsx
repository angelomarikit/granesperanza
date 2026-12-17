import type { AllocationStats } from '@/domains/hotel/hotel-allocation-types'

function formatOperationalDate(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function StatItem({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 first:pl-0">
      <span className="hotel-tabular text-2xl font-semibold leading-none text-white">{value}</span>
      <span className="text-[11px] font-medium tracking-wide text-[var(--hotel-text-muted-on-dark)]">
        {label}
      </span>
    </div>
  )
}

export function RoomOperationsHeader({
  onDate,
  stats,
}: {
  onDate: string
  stats: AllocationStats
}) {
  const pct = Math.min(100, Math.max(0, stats.occupancy_rate))

  return (
    <header className="rounded-[var(--hotel-radius)] bg-[var(--hotel-primary)] px-5 py-4 text-[var(--hotel-text-on-dark)] shadow-[0_2px_8px_rgba(25,60,50,0.2)] md:px-6 md:py-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--hotel-text-muted-on-dark)]">
            Boutique operations
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-white md:text-[1.35rem]">
            Room Management
          </h1>
          <p className="text-sm text-[var(--hotel-text-muted-on-dark)]">
            {formatOperationalDate(onDate)}
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:max-w-2xl lg:items-end">
          <div className="flex w-full flex-wrap items-end justify-between gap-4 lg:justify-end">
            <div className="flex flex-col items-start lg:items-end">
              <span className="hotel-tabular text-3xl font-semibold leading-none text-white">
                {pct}%
              </span>
              <span className="text-[11px] font-medium text-[var(--hotel-text-muted-on-dark)]">
                Occupancy
              </span>
            </div>
            <div className="h-10 w-px shrink-0 bg-white/15 max-lg:hidden" aria-hidden />
            <div className="flex flex-wrap divide-x divide-white/15 max-lg:w-full">
              <StatItem value={stats.available} label="Available" />
              <StatItem value={stats.occupied} label="Occupied" />
              <StatItem value={stats.reserved} label="Reserved" />
              <StatItem value={stats.checked_in_guests} label="Guests in-house" />
            </div>
          </div>

          <div className="h-1 w-full max-w-md overflow-hidden rounded-sm bg-white/10">
            <div
              className="h-full rounded-sm bg-[var(--hotel-champagne)] transition-all duration-500"
              style={{ width: `${pct}%` }}
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Hotel occupancy"
            />
          </div>
        </div>
      </div>
    </header>
  )
}