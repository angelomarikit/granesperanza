import { getSupabase } from '@/core/supabase/client'

export type PublicBranch = {
  code: string
  name: string
  division: string
}

export type PublicService = {
  id: string
  name: string
  sku: string
  unit_price_minor: number
  duration_minutes: number
}

export type PublicStaffOption = {
  user_id: string
  display_name: string
}

function clientError() {
  return { data: null, error: 'Supabase is not configured.' }
}

function asJsonArray<T>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : []
}

export async function fetchPublicBranchDirectory() {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_branch_directory')
  return {
    data: asJsonArray<PublicBranch>(data),
    error: error?.message ?? null,
  }
}

export async function fetchPublicServices(branchCode: string) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_list_services', {
    p_branch_code: branchCode,
  })
  return {
    data: asJsonArray<PublicService>(data),
    error: error?.message ?? null,
  }
}

export async function fetchPublicStaff(branchCode: string) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_list_bookable_staff', {
    p_branch_code: branchCode,
  })
  return {
    data: asJsonArray<PublicStaffOption>(data),
    error: error?.message ?? null,
  }
}

export async function bookSalonAppointment(input: {
  branchCode: string
  serviceId: string
  startAtIso: string
  fullName: string
  email: string
  phone?: string
  customerNote?: string
}) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_book_with_note', {
    p_journey: 'salon',
    p_args: {
      p_branch_code: input.branchCode,
      p_service_id: input.serviceId,
      p_staff_user_id: null,
      p_start_at: input.startAtIso,
      p_full_name: input.fullName,
      p_email: input.email,
      p_phone: input.phone ?? null,
      p_idempotency_key: crypto.randomUUID(),
    },
    p_customer_note: input.customerNote?.trim() || null,
  })
  return { data, error: error?.message ?? null }
}

export async function submitReceptionInquiry(input: {
  contactName: string
  email: string
  phone?: string
  eventDate: string
  guestCount: number
  requirements?: string
  customerNote?: string
}) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_book_with_note', {
    p_journey: 'reception',
    p_args: {
      p_branch_code: 'reception_main',
      p_contact_name: input.contactName,
      p_email: input.email,
      p_phone: input.phone ?? null,
      p_event_date: input.eventDate,
      p_guest_count: input.guestCount,
      p_requirements: input.requirements ?? null,
      p_idempotency_key: crypto.randomUUID(),
    },
    p_customer_note: input.customerNote?.trim() || null,
  })
  return { data, error: error?.message ?? null }
}

export async function requestHotelStay(input: {
  roomType: string
  checkIn: string
  checkOut: string
  guestName: string
  email: string
  phone?: string
  guests: number
  extraBeds: number
  customerNote?: string
  idempotencyKey: string
}) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('public_request_hotel_stay', {
    p_room_type: input.roomType,
    p_check_in: input.checkIn,
    p_check_out: input.checkOut,
    p_guest_name: input.guestName,
    p_email: input.email,
    p_phone: input.phone || null,
    p_guests: input.guests,
    p_extra_beds: input.extraBeds,
    p_customer_note: input.customerNote?.trim() || null,
    p_idempotency_key: input.idempotencyKey,
  })
  return { data, error: error?.message ?? null }
}
