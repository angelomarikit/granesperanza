import { getSupabase } from '@/core/supabase/client'
import type { BranchWithDivision } from '@/types/domain'

export type CatalogItemRow = {
  id: string
  sku: string
  name: string
  item_type: string
  unit_price_minor: number
  track_inventory: boolean
  is_active: boolean
}

export async function fetchCatalogItems(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('catalog_items')
    .select('id, sku, name, item_type, unit_price_minor, track_inventory, is_active')
    .eq('branch_id', branchId)
    .eq('is_active', true)
    .order('name')

  return { data: data as CatalogItemRow[] | null, error: error?.message ?? null }
}

export async function createCatalogItem(
  branch: BranchWithDivision,
  input: {
    sku: string
    name: string
    unitPriceMinor: number
    itemType: 'retail_product' | 'service'
    trackInventory: boolean
    openingQty?: number
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data: item, error } = await supabase
    .from('catalog_items')
    .insert({
      organization_id: branch.organization_id,
      business_id: branch.business_id,
      branch_id: branch.id,
      sku: input.sku.trim(),
      name: input.name.trim(),
      item_type: input.itemType,
      unit_price_minor: input.unitPriceMinor,
      track_inventory: input.trackInventory,
    })
    .select('id')
    .single()

  if (error || !item) {
    return { data: null, error: error?.message ?? 'Create failed' }
  }

  if (
    input.trackInventory &&
    input.openingQty != null &&
    input.openingQty > 0
  ) {
    const { error: stockError } = await supabase.rpc('receive_stock', {
      p_branch_id: branch.id,
      p_catalog_item_id: item.id,
      p_quantity: input.openingQty,
      p_notes: 'Opening quantity',
    })
    if (stockError) {
      return { data: item, error: stockError.message }
    }
  }

  return { data: item, error: null }
}