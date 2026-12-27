export type RoomDisplayStatus =
  | 'available'
  | 'reserved'
  | 'occupied'
  | 'cleaning'
  | 'maintenance'

export type AllocationRoom = {
  room_id: string
  room_number: string
  display_name: string
  room_type_id: string
  room_type_name: string
  max_guests: number
  base_rate_minor: number
  extra_bed_allowed?: boolean
  extra_bed_minor?: number
  extra_beds?: number
  physical_status: string
  housekeeping_status: string
  is_active: boolean
  stay_id: string | null
  booking_ref: string | null
  guest_name: string | null
  adults: number | null
  children: number | null
  check_in: string | null
  check_out: string | null
  stay_status: string | null
  folio_id: string | null
  balance_minor: number
  display_status: RoomDisplayStatus
}

export type AllocationStats = {
  total_rooms: number
  available: number
  occupied: number
  reserved: number
  cleaning: number
  maintenance: number
  checked_in_guests: number
  occupancy_rate: number
  arrivals_today: number
}

export type AllocationBoard = {
  on_date: string
  stats: AllocationStats
  rooms: AllocationRoom[]
  room_types?: string[]
}

/** Each room allows one extra bed, which accommodates one additional guest. */
export const MAX_EXTRA_BEDS = 1

export function extraBedLimit(room: Pick<AllocationRoom, 'extra_bed_allowed'>) {
  return room.extra_bed_allowed ? MAX_EXTRA_BEDS : 0
}

export function isRoomOutOfService(
  room: Pick<AllocationRoom, 'physical_status' | 'housekeeping_status'>,
) {
  return (
    room.physical_status === 'maintenance' ||
    room.physical_status === 'out_of_service' ||
    room.housekeeping_status === 'maintenance'
  )
}

export function roomTileBand(
  room: Pick<AllocationRoom, 'display_status' | 'physical_status'>,
): RoomTileBandStyle {
  const band = ROOM_TILE_BAND[room.display_status]
  return room.physical_status === 'out_of_service' ? { ...band, label: 'Out of service' } : band
}

export type ChargeableStay = {
  stay_id: string
  room_number: string
  guest_name: string
  adults: number
  children: number
  balance_minor: number
}

export type RoomTileBandStyle = {
  label: string
  bandBg: string
  bandText: string
  dot: string
}

export const ROOM_TILE_BAND: Record<RoomDisplayStatus, RoomTileBandStyle> = {
  available: {
    label: 'Available',
    bandBg: '#E7F0E7',
    bandText: '#416B4E',
    dot: '#416B4E',
  },
  reserved: {
    label: 'Reserved',
    bandBg: '#F5EDDA',
    bandText: '#9A7436',
    dot: '#9A7436',
  },
  occupied: {
    label: 'Occupied',
    bandBg: '#F6E5DF',
    bandText: '#9B4C3C',
    dot: '#9B4C3C',
  },
  cleaning: {
    label: 'Cleaning',
    bandBg: '#E7ECF1',
    bandText: '#526D87',
    dot: '#526D87',
  },
  maintenance: {
    label: 'Maintenance',
    bandBg: '#E5E7EA',
    bandText: '#69727C',
    dot: '#69727C',
  },
}

/** @deprecated Use ROOM_TILE_BAND — kept for housekeeping imports during transition */
export const ROOM_STATUS_STYLES = ROOM_TILE_BAND