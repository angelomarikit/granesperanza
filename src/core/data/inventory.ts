import { getSupabase } from '@/core/supabase/client'

export type StockBalanceRow = {
  catalog_item_id: string
  quantity_on_hand: number
}

export async function fetchStockBalances(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('stock_balances')
    .select('catalog_item_id, quantity_on_hand')
    .eq('branch_id', branchId)

  return { data: data as StockBalanceRow[] | null, error: error?.message ?? null }
}

export async function receiveStock(input: {
  branchId: string
  catalogItemId: string
  quantity: number
  notes?: string
}) {
  const supabase = getSupabase()
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase.rpc('receive_stock', {
    p_branch_id: input.branchId,
    p_catalog_item_id: input.catalogItemId,
    p_quantity: input.quantity,
    p_notes: input.notes ?? null,
  })

  return { error: error?.message ?? null }
}