import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export async function fetchAccessibleBranches(): Promise<{
  data: BranchWithDivision[] | null
  error: string | null
}> {
  const supabase = getSupabase()
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured.' }
  }

  const { data, error } = await supabase
    .from('branches')
    .select(
      'id, organization_id, business_id, name, code, created_at, businesses (division)',
    )
    .order('name')

  if (error) {
    return { data: null, error: error.message }
  }

  const mapped: BranchWithDivision[] = (data ?? []).map((row) => {
    const raw = row.businesses as
      | { division: BranchWithDivision['division'] }
      | { division: BranchWithDivision['division'] }[]
      | null
    const biz = Array.isArray(raw) ? raw[0] : raw
    return {
      id: row.id,
      organization_id: row.organization_id,
      business_id: row.business_id,
      name: row.name,
      code: row.code,
      created_at: row.created_at,
      division: biz?.division ?? 'salon_clinic',
    }
  })

  return { data: mapped, error: null }
}