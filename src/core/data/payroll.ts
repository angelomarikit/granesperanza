import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export type PayrollRunRow = {
  id: string
  period_start: string
  period_end: string
  status: string
  approved_at: string | null
}

export type PayrollLineRow = {
  id: string
  staff_user_id: string
  gross_minor: number
  deductions_minor: number
  net_minor: number
  adjustment_notes: string | null
}

export async function fetchPayrollRuns(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('payroll_runs')
    .select('id, period_start, period_end, status, approved_at')
    .eq('branch_id', branchId)
    .order('period_start', { ascending: false })

  return { data: data as PayrollRunRow[] | null, error: error?.message ?? null }
}

export async function createPayrollRun(
  branch: BranchWithDivision,
  input: { periodStart: string; periodEnd: string; notes?: string },
) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('payroll_runs')
    .insert({
      organization_id: branch.organization_id,
      business_id: branch.business_id,
      branch_id: branch.id,
      period_start: input.periodStart,
      period_end: input.periodEnd,
      notes: input.notes ?? null,
      status: 'draft',
    })
    .select('id')
    .single()

  return { data, error: error?.message ?? null }
}

export async function addPayrollLine(
  branch: BranchWithDivision,
  input: {
    payrollRunId: string
    staffUserId: string
    grossMinor: number
    deductionsMinor: number
    adjustmentNotes?: string
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const net = Math.max(0, input.grossMinor - input.deductionsMinor)
  const { error } = await supabase.from('payroll_lines').insert({
    payroll_run_id: input.payrollRunId,
    organization_id: branch.organization_id,
    business_id: branch.business_id,
    branch_id: branch.id,
    staff_user_id: input.staffUserId,
    gross_minor: input.grossMinor,
    deductions_minor: input.deductionsMinor,
    net_minor: net,
    adjustment_notes: input.adjustmentNotes ?? null,
  })

  return { error: error?.message ?? null }
}

export async function fetchPayrollLines(runId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('payroll_lines')
    .select('id, staff_user_id, gross_minor, deductions_minor, net_minor, adjustment_notes')
    .eq('payroll_run_id', runId)

  return { data: data as PayrollLineRow[] | null, error: error?.message ?? null }
}

export async function approvePayrollRun(runId: string) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.rpc('approve_payroll_run', { p_run_id: runId })
  return { error: error?.message ?? null }
}