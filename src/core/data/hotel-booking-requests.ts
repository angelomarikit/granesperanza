import { getSupabase } from '@/core/supabase/client'
import type { Database } from '@/types/database.types'

export type HotelBookingRequest = Database['public']['Tables']['hotel_booking_requests']['Row']
export type HotelRequestStatus = 'pending' | 'allocated' | 'cancelled'

function client() {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

export async function fetchHotelBookingRequests(
  branchId: string,
  status: HotelRequestStatus,
  page: number,
  pageSize: number,
) {
  const { data, error, count } = await client()
    .from('hotel_booking_requests')
    .select('*', { count: 'exact' })
    .eq('branch_id', branchId)
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .order('id')
    .range((page - 1) * pageSize, page * pageSize - 1)
  if (error) throw new Error(error.message)
  return { items: data ?? [], total: count ?? 0 }
}

export async function fetchHotelRequestRooms(requestId: string) {
  const { data, error } = await client().rpc('hotel_request_available_rooms', {
    p_request_id: requestId,
  })
  if (error) throw new Error(error.message)
  return (Array.isArray(data) ? data : []) as Array<{ id: string; room_number: string }>
}

export async function allocateHotelBookingRequest(requestId: string, roomId: string) {
  const { error } = await client().rpc('hotel_allocate_booking_request', {
    p_request_id: requestId,
    p_room_id: roomId,
  })
  if (error) throw new Error(error.message)
}

export async function cancelHotelBookingRequest(requestId: string, reason: string) {
  const { error } = await client().rpc('hotel_cancel_booking_request', {
    p_request_id: requestId,
    p_reason: reason,
  })
  if (error) throw new Error(error.message)
}
