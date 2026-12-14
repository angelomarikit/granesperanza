import { getSupabase } from '@/core/supabase/client'

export type EventInquiryRow = {
  id: string
  contact_name: string
  event_date: string
  guest_count: number
  status: string
  requirements: string | null
}

export async function fetchEventInquiries(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('event_inquiries')
    .select('id, contact_name, event_date, guest_count, status, requirements')
    .eq('branch_id', branchId)
    .order('event_date', { ascending: false })

  return { data: data as EventInquiryRow[] | null, error: error?.message ?? null }
}

export async function createEventInquiry(input: {
  branchId: string
  contactName: string
  eventDate: string
  guestCount: number
  requirements?: string
  contactEmail?: string
  contactPhone?: string
}) {
  const supabase = getSupabase()
  if (!supabase) return { id: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('create_event_inquiry', {
    p_branch_id: input.branchId,
    p_contact_name: input.contactName,
    p_event_date: input.eventDate,
    p_guest_count: input.guestCount,
    p_requirements: input.requirements ?? null,
    p_contact_email: input.contactEmail ?? null,
    p_contact_phone: input.contactPhone ?? null,
  })

  return { id: data as string | null, error: error?.message ?? null }
}

export async function confirmEventReservation(
  inquiryId: string,
  quoteAmountMinor: number,
  depositMinor = 0,
) {
  const supabase = getSupabase()
  if (!supabase) return { id: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('confirm_event_reservation', {
    p_inquiry_id: inquiryId,
    p_quote_amount_minor: quoteAmountMinor,
    p_deposit_minor: depositMinor,
  })

  return { id: data as string | null, error: error?.message ?? null }
}