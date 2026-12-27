export const publicHotelRoomTypes = [
  { name: 'Queen Deluxe', guests: 2, extraBeds: 1 },
  { name: 'Suite Deluxe', guests: 4, extraBeds: 1 },
] as const

export type PublicHotelRoomType = (typeof publicHotelRoomTypes)[number]['name']

export function hotelRoomDescription(room: (typeof publicHotelRoomTypes)[number]) {
  return `${room.guests} persons · Can add ${room.extraBeds} extra bed`
}
