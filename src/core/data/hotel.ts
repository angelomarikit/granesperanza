import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export async function fetchRoomTypes(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('room_types')
    .select('id, name, base_rate_minor, max_guests')
    .eq('branch_id', branchId)

  return { data: data ?? [], error: error?.message ?? null }
}

export async function createRoomType(
  branch: BranchWithDivision,
  input: { name: string; baseRateMinor: number; maxGuests: number },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.from('room_types').insert({
    organization_id: branch.organization_id,
    business_id: branch.business_id,
    branch_id: branch.id,
    name: input.name,
    base_rate_minor: input.baseRateMinor,
    max_guests: input.maxGuests,
  })
  return { error: error?.message ?? null }
}

export async function fetchHotelRooms(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('hotel_rooms')
    .select('id, room_number, status, housekeeping_status, is_active, room_type_id')
    .eq('branch_id', branchId)
    .order('room_number')

  return { data: data ?? [], error: error?.message ?? null }
}

export async function createHotelRoom(
  branch: BranchWithDivision,
  input: { roomTypeId: string; roomNumber: string },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.from('hotel_rooms').insert({
    organization_id: branch.organization_id,
    business_id: branch.business_id,
    branch_id: branch.id,
    room_type_id: input.roomTypeId,
    room_number: input.roomNumber,
  })
  return { error: error?.message ?? null }
}

export type HotelStayRow = {
  id: string
  guest_name: string
  check_in: string
  check_out: string
  status: string
  room_id: string
  extra_beds?: number
}

export async function fetchHotelStays(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('hotel_stays')
    .select('id, guest_name, check_in, check_out, status, room_id, extra_beds')
    .eq('branch_id', branchId)
    .order('check_in', { ascending: false })

  return { data: data as HotelStayRow[] | null, error: error?.message ?? null }
}

export async function bookHotelStay(input: {
  branchId: string
  roomId: string
  guestName: string
  checkIn: string
  checkOut: string
  confirm: boolean
}) {
  const supabase = getSupabase()
  if (!supabase) return { id: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('book_hotel_stay', {
    p_branch_id: input.branchId,
    p_room_id: input.roomId,
    p_guest_name: input.guestName,
    p_check_in: input.checkIn,
    p_check_out: input.checkOut,
    p_confirm: input.confirm,
  })

  return { id: data as string | null, error: error?.message ?? null }
}

export async function fetchHousekeeping(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('housekeeping_tasks')
    .select('id, room_id, status, notes, created_at')
    .eq('branch_id', branchId)
    .order('created_at', { ascending: false })

  return { data, error: error?.message ?? null }
}

export async function updateHousekeepingTask(
  taskId: string,
  status: 'pending' | 'in_progress' | 'done',
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('housekeeping_tasks')
    .update({
      status,
      completed_at: status === 'done' ? new Date().toISOString() : null,
    })
    .eq('id', taskId)

  return { error: error?.message ?? null }
}
export async function fetchHotelInventorySettings(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const [types, rooms] = await Promise.all([
    supabase
      .from('room_types')
      .select('id, name, base_rate_minor, max_guests, is_active, extra_bed_allowed, extra_bed_minor')
      .eq('branch_id', branchId)
      .order('name'),
    supabase
      .from('hotel_rooms')
      .select('id, room_number, room_type_id, is_active')
      .eq('branch_id', branchId)
      .order('room_number'),
  ])

  if (types.error || rooms.error) {
    return { data: null, error: types.error?.message ?? rooms.error?.message ?? 'Unable to load inventory.' }
  }
  return { data: { types: types.data ?? [], rooms: rooms.data ?? [] }, error: null }
}

export type HotelInventoryType = NonNullable<
  Awaited<ReturnType<typeof fetchHotelInventorySettings>>['data']
>['types'][number]

export async function updateHotelRoomTypeRates(
  roomTypeId: string,
  input: { baseRateMinor: number; extraBedAllowed: boolean; extraBedMinor: number },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_update_room_type_settings', {
    p_room_type_id: roomTypeId,
    p_payload: {
      base_rate_minor: input.baseRateMinor,
      extra_bed_allowed: input.extraBedAllowed,
      extra_bed_minor: input.extraBedMinor,
    },
  })
  return { error: error?.message ?? null }
}

export async function assignHotelRoomType(roomId: string, roomTypeId: string) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_update_room_settings', {
    p_room_id: roomId,
    p_room_type_id: roomTypeId,
  })
  return { error: error?.message ?? null }
}
