import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export type ExpenseRow = {
  id: string
  category: string
  description: string
  amount_minor: number
  expense_date: string
}

export async function fetchExpenses(branchId: string, from: string, to: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('expenses')
    .select('id, category, description, amount_minor, expense_date')
    .eq('branch_id', branchId)
    .gte('expense_date', from)
    .lte('expense_date', to)
    .order('expense_date', { ascending: false })

  return { data: data as ExpenseRow[] | null, error: error?.message ?? null }
}

export async function createExpense(
  branch: BranchWithDivision,
  input: {
    category: string
    description: string
    amountMinor: number
    expenseDate: string
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.from('expenses').insert({
    organization_id: branch.organization_id,
    business_id: branch.business_id,
    branch_id: branch.id,
    category: input.category.trim(),
    description: input.description.trim(),
    amount_minor: input.amountMinor,
    expense_date: input.expenseDate,
  })

  return { error: error?.message ?? null }
}

export async function sumExpensesMinor(branchId: string, from: string, to: string) {
  const result = await fetchExpenses(branchId, from, to)
  if (result.error || !result.data) return { total: 0, error: result.error }
  const total = result.data.reduce((s, e) => s + e.amount_minor, 0)
  return { total, error: null }
}