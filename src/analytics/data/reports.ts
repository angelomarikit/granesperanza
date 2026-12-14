import { getSupabase } from '@/core/supabase/client'
import type { BranchKpiReport, OwnerKpiReport } from '@/analytics/types'

function clientError() {
  return { data: null, error: 'Supabase is not configured.' }
}

export async function fetchBranchKpiReport(
  branchId: string,
  from: string,
  to: string,
) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('report_branch_kpis', {
    p_branch_id: branchId,
    p_from: from,
    p_to: to,
  })
  return {
    data: data as BranchKpiReport | null,
    error: error?.message ?? null,
  }
}

export async function fetchOwnerKpiReport(
  from: string,
  to: string,
  includeProfit: boolean,
) {
  const supabase = getSupabase()
  if (!supabase) return clientError()
  const { data, error } = await supabase.rpc('report_owner_kpis', {
    p_from: from,
    p_to: to,
    p_include_profit: includeProfit,
  })
  return {
    data: data as OwnerKpiReport | null,
    error: error?.message ?? null,
  }
}