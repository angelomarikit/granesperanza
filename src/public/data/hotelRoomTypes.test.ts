import { describe, expect, it } from 'vitest'

import {
  hotelRoomDescription,
  hotelRoomLabel,
  isHotelRoomAvailable,
  sortHotelRoomTypes,
} from '@/public/data/hotelRoomTypes'
import type { HotelAvailabilityRow } from '@/public/data/publicBooking'

function room(name: string, available: number): HotelAvailabilityRow {
  return {
    room_type_id: name,
    room_type_name: name,
    base_rate_minor: 350000,
    available_rooms: available,
  }
}

describe('public hotel room types', () => {
  it('orders the four hotel types and retains custom types', () => {
    const rows = [room('Deluxe', 8), room('Family', 1), room('Queen Deluxe', 0), room('Suite Deluxe', 1), room('Queen', 5)]
    expect(sortHotelRoomTypes(rows).map((r) => r.room_type_name)).toEqual([
      'Queen',
      'Deluxe',
      'Queen Deluxe',
      'Suite Deluxe',
      'Family',
    ])
    expect(rows[0].room_type_name).toBe('Deluxe')
  })

  it.each([
    ['Queen', 2],
    ['Deluxe', 2],
    ['Queen Deluxe', 2],
    ['Suite Deluxe', 4],
  ])('describes occupancy and extra beds for %s', (name, guests) => {
    expect(hotelRoomDescription(room(name, 1))).toBe(`${guests} pax · extra bed available`)
    expect(hotelRoomLabel(room(name, 1))).toContain(`${name} · ${guests} pax · `)
    expect(hotelRoomLabel(room(name, 1))).toContain('1 left')
  })

  it('makes Queen Deluxe bookable only when rooms are available', () => {
    expect(isHotelRoomAvailable(room('Queen Deluxe', 0))).toBe(false)
    expect(hotelRoomLabel(room('Queen Deluxe', 0))).toContain('Unavailable')
    expect(isHotelRoomAvailable(room('Queen Deluxe', 1))).toBe(true)
    expect(hotelRoomLabel(room('Queen Deluxe', 1))).toContain('1 left')
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid availability %s', (count) => {
    expect(isHotelRoomAvailable(room('Queen', count))).toBe(false)
  })

  it('preserves custom room types without assigning occupancy', () => {
    const custom = room('Standard', 3)
    expect(hotelRoomDescription(custom)).toBeNull()
    expect(hotelRoomLabel(custom)).toMatch(/^Standard · .*\/night · 3 left$/)
  })
})
