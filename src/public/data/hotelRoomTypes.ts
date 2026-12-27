import { formatMinorUnits } from '@/lib/money'
import type { HotelAvailabilityRow } from '@/public/data/publicBooking'

// The public availability RPC returns names, rates and counts only.
// These are the default occupancies defined by the M30 hotel inventory.
const roomTypes = new Map<string, { order: number; guests: number }>([
  ['queen', { order: 0, guests: 2 }],
  ['deluxe', { order: 1, guests: 2 }],
  ['queen deluxe', { order: 2, guests: 2 }],
  ['suite deluxe', { order: 3, guests: 4 }],
])

function details(row: HotelAvailabilityRow) {
  return roomTypes.get(row.room_type_name.trim().toLowerCase())
}

export function isHotelRoomAvailable(row: HotelAvailabilityRow): boolean {
  const count = Number(row.available_rooms)
  return Number.isFinite(count) && count > 0
}

export function sortHotelRoomTypes(rows: HotelAvailabilityRow[]): HotelAvailabilityRow[] {
  return [...rows].sort(
    (a, b) => (details(a)?.order ?? roomTypes.size) - (details(b)?.order ?? roomTypes.size),
  )
}

export function hotelRoomDescription(row: HotelAvailabilityRow): string | null {
  const info = details(row)
  return info ? `${info.guests} pax · extra bed available` : null
}

export function hotelRoomLabel(row: HotelAvailabilityRow): string {
  const info = details(row)
  return [
    row.room_type_name,
    ...(info ? [`${info.guests} pax`] : []),
    `${formatMinorUnits(row.base_rate_minor)}/night`,
    isHotelRoomAvailable(row) ? `${row.available_rooms} left` : 'Unavailable',
  ].join(' · ')
}
