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
  duration_minutes?: number
  bookable_online?: boolean
}

export async function fetchCatalogItems(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('catalog_items')
    .select(
      'id, sku, name, item_type, unit_price_minor, track_inventory, is_active, duration_minutes, bookable_online',
    )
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
    durationMinutes?: number
    bookableOnline?: boolean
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
      ...(input.itemType === 'service'
        ? {
            duration_minutes: input.durationMinutes ?? 60,
            bookable_online: input.bookableOnline ?? true,
          }
        : {}),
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

/** POS staff: create a service (also listed on public salon booking when enabled). */
export async function createBranchService(
  branchId: string,
  input: {
    name: string
    unitPriceMinor: number
    sku?: string
    durationMinutes?: number
    bookableOnline?: boolean
  },
) {
  const supabase = getSupabase()
  if (!supabase) return { id: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('create_branch_service', {
    p_branch_id: branchId,
    p_name: input.name.trim(),
    p_unit_price_minor: input.unitPriceMinor,
    p_sku: input.sku ?? null,
    p_duration_minutes: input.durationMinutes ?? 60,
    p_bookable_online: input.bookableOnline ?? true,
  })

  return { id: data as string | null, error: error?.message ?? null }
}