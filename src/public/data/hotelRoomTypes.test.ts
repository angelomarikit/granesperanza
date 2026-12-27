import { describe, expect, it } from 'vitest'

import { hotelRoomDescription, publicHotelRoomTypes } from '@/public/data/hotelRoomTypes'

describe('public hotel room types', () => {
  it('offers only Queen Deluxe and Suite Deluxe with their occupancy', () => {
    expect(publicHotelRoomTypes.map((room) => [room.name, hotelRoomDescription(room)])).toEqual([
      ['Queen Deluxe', '2 persons · Can add 1 extra bed'],
      ['Suite Deluxe', '4 persons · Can add 1 extra bed'],
    ])
  })
})
