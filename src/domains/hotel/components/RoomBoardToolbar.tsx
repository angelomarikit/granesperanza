import { Search } from 'lucide-react'

import type { RoomDisplayStatus } from '@/domains/hotel/hotel-allocation-types'
import { cn } from '@/lib/utils'

const STATUS_FILTERS: Array<{ id: RoomDisplayStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All Rooms' },
  { id: 'available', label: 'Available' },
  { id: 'occupied', label: 'Occupied' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'maintenance', label: 'Maintenance' },
]

export function RoomBoardToolbar({
  totalRooms,
  onDate,
  onDateChange,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  roomTypes,
  typeFilter,
  onTypeFilterChange,
}: {
  totalRooms: number
  onDate: string
  onDateChange: (v: string) => void
  search: string
  onSearchChange: (v: string) => void
  statusFilter: RoomDisplayStatus | 'all'
  onStatusFilterChange: (v: RoomDisplayStatus | 'all') => void
  roomTypes: string[]
  typeFilter: string
  onTypeFilterChange: (v: string) => void
}) {
  return (
    <div className="rounded-[var(--hotel-radius)] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] px-4 py-3 shadow-[0_1px_2px_rgba(36,55,46,0.04)]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-base font-semibold text-[var(--hotel-text)]">Room Board</h2>
          <span className="hotel-tabular text-sm text-[var(--hotel-text-muted)]">
            · {totalRooms} rooms
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="room-board-date">
            Booking date
          </label>
          <input
            id="room-board-date"
            type="date"
            value={onDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="hotel-tabular h-9 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] px-3 text-sm text-[var(--hotel-text)] outline-none focus:border-[var(--hotel-primary)]"
          />

          <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--hotel-text-muted)]" />
            <input
              type="search"
              placeholder="Room or guest"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] py-1 pl-9 pr-3 text-sm outline-none focus:border-[var(--hotel-primary)]"
            />
          </div>

          {roomTypes.length > 1 ? (
            <select
              value={typeFilter}
              onChange={(e) => onTypeFilterChange(e.target.value)}
              className="h-9 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] px-2 text-sm text-[var(--hotel-text)] outline-none focus:border-[var(--hotel-primary)]"
              aria-label="Room type"
            >
              {roomTypes.map((t) => (
                <option key={t} value={t}>
                  {t === 'all' ? 'All types' : t}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-0 overflow-x-auto rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-0.5">
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onStatusFilterChange(f.id)}
              className={cn(
                'rounded-[6px] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
                active
                  ? 'bg-[var(--hotel-primary)] text-white shadow-sm'
                  : 'text-[var(--hotel-text-muted)] hover:text-[var(--hotel-text)]',
              )}
            >
              {f.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}