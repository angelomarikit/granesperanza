import { ChevronRight, DoorOpen } from 'lucide-react'

import { roomTileBand, type AllocationRoom } from '@/domains/hotel/hotel-allocation-types'
import { cn } from '@/lib/utils'

function GuestCapacityDots({ filled, max }: { filled: number; max: number }) {
  return (
    <div className="flex gap-0.5" aria-hidden>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            i < filled ? 'bg-[var(--hotel-primary-mid)]' : 'bg-[var(--hotel-border)]',
          )}
        />
      ))}
    </div>
  )
}

function formatShortDate(iso: string | null) {
  if (!iso) return null
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'short',
    day: 'numeric',
  })
}

export function RoomTile({
  room,
  selected,
  onClick,
}: {
  room: AllocationRoom
  selected?: boolean
  onClick: () => void
}) {
  const band = roomTileBand(room)
  const guests =
    room.adults != null && room.children != null ? room.adults + room.children : 0
  const showGuestCount =
    room.display_status === 'occupied' ||
    room.display_status === 'reserved' ||
    guests > 0

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex min-h-[148px] w-full flex-col overflow-hidden rounded-[var(--hotel-radius)] border bg-[var(--hotel-surface)] text-left shadow-[0_1px_2px_rgba(36,55,46,0.06)] transition-all duration-150',
        'border-[var(--hotel-border)] hover:-translate-y-0.5 hover:border-[#c9cac3] hover:shadow-[0_4px_12px_rgba(36,55,46,0.08)]',
        selected &&
          'outline outline-2 outline-offset-2 outline-[var(--hotel-primary)] ring-0',
      )}
    >
      <div className="flex flex-1 flex-col gap-2 px-3 pt-3 pb-2">
        <div className="flex items-start justify-between gap-1">
          <p className="hotel-tabular text-[1.75rem] font-semibold leading-none tracking-tight text-[var(--hotel-text)]">
            {room.room_number}
          </p>
          <DoorOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hotel-text-muted)] opacity-80" aria-hidden />
        </div>
        <p className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--hotel-text-muted)]">
          {room.room_type_name}
        </p>

        <MiddleSection room={room} guests={guests} />
      </div>

      <div
        className="flex min-h-[32px] items-center justify-between gap-1 px-2.5 py-1.5 text-[11px] font-semibold"
        style={{ backgroundColor: band.bandBg, color: band.bandText }}
      >
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: band.dot }} />
          <span className="truncate">{band.label}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 hotel-tabular">
          {showGuestCount && guests > 0 ? (
            <span>
              {guests}/{room.max_guests + (room.extra_beds ?? 0)}
            </span>
          ) : null}
          <ChevronRight className="h-3 w-3 opacity-60" aria-hidden />
        </span>
      </div>
    </button>
  )
}

function MiddleSection({ room, guests }: { room: AllocationRoom; guests: number }) {
  const status = room.display_status

  if (status === 'available') {
    return (
      <div className="mt-auto space-y-1.5">
        <p className="text-[11px] text-[var(--hotel-text-muted)]">
            Up to <span className="hotel-tabular font-medium text-[var(--hotel-text)]">{room.max_guests}</span> guests
            {room.extra_bed_allowed ? ' + extra bed' : ''}
        </p>
        <GuestCapacityDots filled={0} max={Math.min(room.max_guests, 6)} />
      </div>
    )
  }

  if (status === 'occupied') {
    return (
      <span className="mt-auto block space-y-1 text-[11px] leading-snug">
        <p className="truncate font-medium text-[var(--hotel-text)]">{room.guest_name}</p>
        <p className="text-[var(--hotel-text-muted)]">
          <span className="hotel-tabular">{guests}</span> in-house · out {formatShortDate(room.check_out)}
        </p>
      </span>
    )
  }

  if (status === 'reserved') {
    return (
      <span className="mt-auto block space-y-1 text-[11px] leading-snug">
        <p className="truncate font-medium text-[var(--hotel-text)]">{room.guest_name ?? 'Guest'}</p>
        <p className="text-[var(--hotel-text-muted)]">
          <span className="hotel-tabular">{guests || '—'}</span> arriving {formatShortDate(room.check_in)}
        </p>
      </span>
    )
  }

  if (status === 'cleaning') {
    return (
      <p className="mt-auto text-[11px] leading-snug text-[var(--hotel-text-muted)]">
        Housekeeping {room.housekeeping_status.replace(/_/g, ' ')}
      </p>
    )
  }

  return (
    <p className="mt-auto text-[11px] leading-snug text-[var(--hotel-text-muted)]">
      {room.physical_status === 'out_of_service'
        ? 'Unavailable for booking'
        : 'Out of service — maintenance'}
    </p>
  )
}
