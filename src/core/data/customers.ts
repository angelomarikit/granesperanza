import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export type CustomerRow = {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  created_at: string
}

export function filterCustomers(customers: CustomerRow[], search: string): CustomerRow[] {
  const q = search.trim().toLowerCase()
  if (!q) return customers
  return customers.filter((customer) =>
    [customer.full_name, customer.email, customer.phone].some((value) =>
      (value ?? '').toLowerCase().includes(q),
    ),
  )
}

export async function fetchCustomers(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('customers')
    .select('id, full_name, email, phone, created_at')
    .eq('branch_id', branchId)
    .order('full_name')

  return { data: data as CustomerRow[] | null, error: error?.message ?? null }
}

export async function createCustomer(
  branch: BranchWithDivision,
  input: { fullName: string; email?: string; phone?: string },
) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('customers')
    .insert({
      organization_id: branch.organization_id,
      business_id: branch.business_id,
      branch_id: branch.id,
      full_name: input.fullName.trim(),
      email: input.email?.trim() || null,
      phone: input.phone?.trim() || null,
    })
    .select('id')
    .single()

  return { data, error: error?.message ?? null }
}