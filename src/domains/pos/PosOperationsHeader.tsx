import { Link } from 'react-router-dom'

import type { PosDivisionProfile } from '@/domains/pos/pos-division-config'
import { formatMinorUnits } from '@/lib/money'
import { cn } from '@/lib/utils'

export function PosOperationsHeader({
  profile,
  branchName,
  totalMinor,
  showAllocationLink,
}: {
  profile: PosDivisionProfile
  branchName: string
  totalMinor: number | null
  showAllocationLink?: boolean
}) {
  const isHotel = profile.theme === 'hotel-ops'

  if (isHotel) {
    return (
      <header className="hotel-ops-banner flex flex-col gap-4 rounded-[var(--hotel-radius)] px-5 py-4 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--hotel-primary-mid)]">
            {branchName}
          </p>
          <h1 className="font-[family-name:var(--font-serif)] text-2xl font-semibold tracking-tight text-[var(--hotel-primary-deep)] md:text-[1.6rem]">
            {profile.title}
          </h1>
          <p className="max-w-xl text-sm text-[var(--hotel-text-muted)]">{profile.subtitle}</p>
          {showAllocationLink ? (
            <Link
              to="/internal/hotel/allocation"
              className="inline-block text-sm font-semibold text-[var(--hotel-primary)] underline-offset-2 hover:text-[var(--hotel-primary-mid)] hover:underline"
            >
              Room management →
            </Link>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col rounded-[8px] border border-[var(--hotel-gold-ring)] bg-[var(--hotel-gold-light)] px-4 py-3 md:items-end">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-primary-mid)]">
            Cart total
          </span>
          <span className="text-3xl font-semibold tabular-nums tracking-tight text-[var(--hotel-primary-deep)]">
            {totalMinor === null ? '—' : formatMinorUnits(totalMinor)}
          </span>
        </div>
      </header>
    )
  }

  return (
    <header
      className={cn(
        'flex flex-col gap-3 rounded-[var(--ops-radius,10px)] px-5 py-4 md:flex-row md:items-center md:justify-between',
        'bg-[var(--ops-primary)] text-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]',
      )}
    >
      <div className="min-w-0 space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
          {branchName}
        </p>
        <h1 className="text-xl font-semibold tracking-tight md:text-[1.35rem]">{profile.title}</h1>
        <p className="max-w-xl text-sm text-white/80">{profile.subtitle}</p>
      </div>
      <div className="flex shrink-0 flex-col items-start md:items-end">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
          Cart total
        </span>
        <span className="text-3xl font-semibold tabular-nums tracking-tight">
          {totalMinor === null ? '—' : formatMinorUnits(totalMinor)}
        </span>
      </div>
    </header>
  )
}