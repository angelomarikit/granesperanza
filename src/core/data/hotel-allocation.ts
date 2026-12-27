import type {
  AllocationBoard,
  ChargeableStay,
} from '@/domains/hotel/hotel-allocation-types'
import type { CartLine } from '@/core/data/sales'
import { getSupabase } from '@/core/supabase/client'

export async function fetchAllocationBoard(branchId: string, onDate: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('hotel_room_allocation_board', {
    p_branch_id: branchId,
    p_on_date: onDate,
  })

  return {
    data: data as AllocationBoard | null,
    error: error?.message ?? null,
  }
}

export async function createHotelReservation(input: {
  branchId: string
  roomId: string
  guestName: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  guestPhone?: string
  guestEmail?: string
  customerId?: string | null
  bookingSource?: string
  specialRequests?: string
  expectedArrival?: string
  expectedDeparture?: string
  checkInNow?: boolean
  extraBeds?: number
}) {
  const supabase = getSupabase()
  if (!supabase) return { stayId: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('hotel_create_reservation', {
    p_branch_id: input.branchId,
    p_room_id: input.roomId,
    p_guest_name: input.guestName,
    p_check_in: input.checkIn,
    p_check_out: input.checkOut,
    p_adults: input.adults,
    p_children: input.children,
    p_guest_phone: input.guestPhone ?? null,
    p_guest_email: input.guestEmail ?? null,
    p_customer_id: input.customerId ?? null,
    p_booking_source: input.bookingSource ?? null,
    p_special_requests: input.specialRequests ?? null,
    p_expected_arrival: input.expectedArrival ?? null,
    p_expected_departure: input.expectedDeparture ?? null,
    p_check_in_now: input.checkInNow ?? false,
    p_extra_beds: input.extraBeds ?? 0,
  })

  return { stayId: data as string | null, error: error?.message ?? null }
}

export async function checkInHotelStay(
  stayId: string,
  options?: { extraBeds: number; adults: number; children: number },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_check_in_stay', {
    p_stay_id: stayId,
    ...(options
      ? {
          p_extra_beds: options.extraBeds,
          p_adults: options.adults,
          p_children: options.children,
        }
      : {}),
  })
  return { error: error?.message ?? null }
}

export async function addHotelExtraBeds(input: {
  stayId: string
  extraBeds: number
  expectedExtraBeds: number
  adults: number
  children: number
}) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_add_extra_beds', {
    p_stay_id: input.stayId,
    p_extra_beds: input.extraBeds,
    p_expected_extra_beds: input.expectedExtraBeds,
    p_adults: input.adults,
    p_children: input.children,
  })
  return { error: error?.message ?? null }
}

export async function checkOutHotelStay(
  stayId: string,
  paymentMethod: string,
  paymentMinor: number,
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_check_out_stay', {
    p_stay_id: stayId,
    p_payment_method: paymentMethod,
    p_payment_minor: paymentMinor,
  })
  return { error: error?.message ?? null }
}

export async function cancelHotelStay(stayId: string) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_cancel_stay', { p_stay_id: stayId })
  return { error: error?.message ?? null }
}

export async function fetchChargeableStays(hotelBranchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('hotel_list_chargeable_stays', {
    p_hotel_branch_id: hotelBranchId,
  })

  return {
    data: (data ?? []) as ChargeableStay[],
    error: error?.message ?? null,
  }
}

export async function chargeSaleToRoom(input: {
  stayId: string
  sourceBranchId: string
  lines: CartLine[]
  idempotencyKey: string
}) {
  const supabase = getSupabase()
  if (!supabase) return { saleId: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('pos_charge_to_room', {
    p_stay_id: input.stayId,
    p_source_branch_id: input.sourceBranchId,
    p_lines: input.lines,
    p_idempotency_key: input.idempotencyKey,
  })

  return { saleId: data as string | null, error: error?.message ?? null }
}

export async function fetchHotelFolioDetail(stayId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('hotel_folio_detail', { p_stay_id: stayId })
  return { data, error: error?.message ?? null }
}

export async function markHotelRoomReady(roomId: string) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_mark_room_ready', { p_room_id: roomId })
  return { error: error?.message ?? null }
}
export type HotelRoomStatusChange = 'available' | 'maintenance' | 'out_of_service'

export async function setHotelRoomStatus(
  roomId: string,
  branchId: string,
  status: HotelRoomStatusChange,
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }
  const { error } = await supabase.rpc('hotel_set_room_status', {
    p_room_id: roomId,
    p_status: status,
    p_branch_id: branchId,
  })
  return { error: error?.message ?? null }
}

export async function fetchCanManageHotelRoomStatus(branchId: string, userId: string) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')

  const branch = await supabase.from('branches').select('organization_id').eq('id', branchId).maybeSingle()
  if (branch.error) throw new Error(branch.error.message)
  if (!branch.data) return false

  const memberships = await supabase
    .from('memberships')
    .select('branch_id, role_id')
    .eq('user_id', userId)
    .eq('organization_id', branch.data.organization_id)
    .eq('status', 'active')
  if (memberships.error) throw new Error(memberships.error.message)
  const rows = memberships.data ?? []
  if (rows.length === 0) return false

  const roleIds = [...new Set(rows.map((m) => m.role_id))]
  const [owners, capabilities] = await Promise.all([
    supabase.from('roles').select('id').in('id', roleIds).eq('code', 'owner'),
    supabase
      .from('role_capabilities')
      .select('role_id')
      .in('role_id', roleIds)
      .eq('capability_code', 'module.calendar.manage'),
  ])
  if (owners.error) throw new Error(owners.error.message)
  if (capabilities.error) throw new Error(capabilities.error.message)
  if ((owners.data ?? []).length > 0) return true

  const allowed = new Set((capabilities.data ?? []).map((c) => c.role_id))
  return rows.some((m) => m.branch_id === branchId && allowed.has(m.role_id))
}

export async function fetchHotelRoomReservations(roomId: string, branchId: string, fromDate: string) {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('hotel_stays')
    .select('id, booking_ref, check_in, check_out')
    .eq('branch_id', branchId)
    .eq('room_id', roomId)
    .eq('status', 'confirmed')
    .gt('check_out', fromDate)
    .order('check_in')
    .limit(6)
  if (error) throw new Error(error.message)
  return data ?? []
}
