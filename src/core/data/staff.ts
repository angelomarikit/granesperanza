import { getSupabase } from '@/core/supabase/client'

export type BranchStaffRow = {
  user_id: string
  display_name: string | null
  email: string | null
}

export async function fetchBranchStaff(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data: memberships, error: memError } = await supabase
    .from('memberships')
    .select('user_id')
    .eq('branch_id', branchId)
    .eq('status', 'active')

  if (memError) return { data: null, error: memError.message }
  const userIds = (memberships ?? []).map((m) => m.user_id)
  if (userIds.length === 0) return { data: [] as BranchStaffRow[], error: null }

  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('id, display_name, email')
    .in('id', userIds)

  if (profError) return { data: null, error: profError.message }

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]))
  const rows: BranchStaffRow[] = userIds.map((user_id) => {
    const p = profileMap.get(user_id)
    return {
      user_id,
      display_name: p?.display_name ?? null,
      email: p?.email ?? null,
    }
  })

  return { data: rows, error: null }
}

export function staffLabel(row: BranchStaffRow): string {
  return row.display_name ?? row.email ?? row.user_id.slice(0, 8)
}