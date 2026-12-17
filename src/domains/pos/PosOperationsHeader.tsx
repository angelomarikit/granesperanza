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
  totalMinor: number
  showAllocationLink?: boolean
}) {
  const isHotel = profile.theme === 'hotel-ops'

  return (
    <header
      className={cn(
        'flex flex-col gap-3 rounded-[var(--ops-radius,10px)] px-5 py-4 md:flex-row md:items-center md:justify-between',
        isHotel
          ? 'bg-[var(--hotel-primary)] text-[var(--hotel-text-on-dark)] shadow-[0_2px_8px_rgba(25,60,50,0.2)]'
          : 'bg-[var(--ops-primary)] text-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]',
      )}
    >
      <div className="min-w-0 space-y-1">
        <p
          className={cn(
            'text-[11px] font-semibold uppercase tracking-[0.12em]',
            isHotel ? 'text-[var(--hotel-text-muted-on-dark)]' : 'text-white/70',
          )}
        >
          {branchName}
        </p>
        <h1 className="text-xl font-semibold tracking-tight md:text-[1.35rem]">{profile.title}</h1>
        <p
          className={cn(
            'max-w-xl text-sm',
            isHotel ? 'text-[var(--hotel-text-muted-on-dark)]' : 'text-white/80',
          )}
        >
          {profile.subtitle}
        </p>
        {showAllocationLink ? (
          <Link
            to="/internal/hotel/allocation"
            className={cn(
              'inline-block text-sm font-semibold underline-offset-2 hover:underline',
              isHotel ? 'text-[var(--hotel-champagne)]' : 'text-[var(--ops-accent)]',
            )}
          >
            Room management →
          </Link>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-start md:items-end">
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-wide',
            isHotel ? 'text-[var(--hotel-text-muted-on-dark)]' : 'text-white/70',
          )}
        >
          Cart total
        </span>
        <span className="text-3xl font-semibold tabular-nums tracking-tight">
          {formatMinorUnits(totalMinor)}
        </span>
      </div>
    </header>
  )
}