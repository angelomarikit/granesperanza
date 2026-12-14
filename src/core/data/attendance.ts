import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export type AttendanceRow = {
  id: string
  staff_user_id: string
  work_date: string
  status: string
  notes: string | null
}

export async function fetchAttendance(branchId: string, from: string, to: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('attendance_records')
    .select('id, staff_user_id, work_date, status, notes')
    .eq('branch_id', branchId)
    .gte('work_date', from)
    .lte('work_date', to)
    .order('work_date', { ascending: false })

  return { data: data as AttendanceRow[] | null, error: error?.message ?? null }
}

export async function upsertAttendance(
  branch: BranchWithDivision,
  input: {
    staffUserId: string
    workDate: string
    status: 'present' | 'absent' | 'leave' | 'half_day'
    notes?: string
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.from('attendance_records').upsert(
    {
      organization_id: branch.organization_id,
      business_id: branch.business_id,
      branch_id: branch.id,
      staff_user_id: input.staffUserId,
      work_date: input.workDate,
      status: input.status,
      notes: input.notes ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'branch_id,staff_user_id,work_date' },
  )

  return { error: error?.message ?? null }
}