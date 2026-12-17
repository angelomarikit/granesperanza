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
      <span className="hotel-tabular text-2xl font-semibold leading-none text-[var(--hotel-primary-deep)]">
        {value}
      </span>
      <span className="text-[11px] font-medium tracking-wide text-[var(--hotel-text-muted)]">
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
    <header className="hotel-ops-banner overflow-hidden rounded-[var(--hotel-radius)]">
      <div className="border-b border-[var(--hotel-gold-ring)] bg-[var(--hotel-gold-light)] px-5 py-2 md:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--hotel-primary-mid)]">
          Boutique operations · {formatOperationalDate(onDate)}
        </p>
      </div>
      <div className="flex flex-col gap-4 px-5 py-4 md:px-6 md:py-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="font-[family-name:var(--font-serif)] text-2xl font-semibold tracking-tight text-[var(--hotel-primary-deep)] md:text-[1.5rem]">
            Room Management
          </h1>
          <p className="text-sm text-[var(--hotel-text-muted)]">
            Occupancy and guest flow for fourteen rooms.
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 lg:max-w-2xl lg:items-end">
          <div className="flex w-full flex-wrap items-end justify-between gap-4 lg:justify-end">
            <div className="flex flex-col items-start lg:items-end">
              <span className="hotel-tabular text-3xl font-semibold leading-none text-[var(--hotel-primary)]">
                {pct}%
              </span>
              <span className="text-[11px] font-medium text-[var(--hotel-text-muted)]">Occupancy</span>
            </div>
            <div className="h-10 w-px shrink-0 bg-[var(--hotel-gold-ring)] max-lg:hidden" aria-hidden />
            <div className="flex flex-wrap divide-x divide-[var(--hotel-gold-ring)] max-lg:w-full">
              <StatItem value={stats.available} label="Available" />
              <StatItem value={stats.occupied} label="Occupied" />
              <StatItem value={stats.reserved} label="Reserved" />
              <StatItem value={stats.checked_in_guests} label="Guests in-house" />
            </div>
          </div>

          <div className="h-1.5 w-full max-w-md overflow-hidden rounded-sm bg-[var(--hotel-gold-ring)]">
            <div
              className="h-full rounded-sm bg-[var(--hotel-primary)] transition-all duration-500"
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