import { manilaDateRangeUtc } from '@/lib/dates'
import { getSupabase } from '@/core/supabase/client'
import type { AppointmentStaffStatus } from '@/core/calendar/appointment-status'
import type { BranchWithDivision } from '@/types/domain'

export type AppointmentRow = {
  id: string
  start_at: string
  end_at: string
  status: string
  staff_user_id: string | null
  catalog_item_id: string
}

export async function fetchAppointments(branchId: string, from: string, to: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { fromIso, toExclusiveIso } = manilaDateRangeUtc(from, to)

  const { data, error } = await supabase
    .from('appointments')
    .select('id, start_at, end_at, status, staff_user_id, catalog_item_id')
    .eq('branch_id', branchId)
    .gte('start_at', fromIso)
    .lt('start_at', toExclusiveIso)
    .order('start_at')

  return { data: data as AppointmentRow[] | null, error: error?.message ?? null }
}

export async function setAppointmentStatus(
  appointmentId: string,
  status: AppointmentStaffStatus,
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.rpc('set_appointment_status', {
    p_appointment_id: appointmentId,
    p_status: status,
  })
  return { error: error?.message ?? null }
}

export async function scheduleAppointment(
  branch: BranchWithDivision,
  input: {
    catalogItemId: string
    staffUserId: string
    customerId: string | null
    startAt: string
    durationMinutes: number
    notes?: string
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { id: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('schedule_appointment', {
    p_branch_id: branch.id,
    p_catalog_item_id: input.catalogItemId,
    p_staff_user_id: input.staffUserId,
    p_customer_id: input.customerId,
    p_start_at: input.startAt,
    p_duration_minutes: input.durationMinutes,
    p_notes: input.notes ?? null,
  })

  return { id: data as string | null, error: error?.message ?? null }
}

export async function completeAppointment(appointmentId: string, commissionMinor = 0) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.rpc('complete_appointment', {
    p_appointment_id: appointmentId,
    p_commission_minor: commissionMinor,
  })
  return { error: error?.message ?? null }
}