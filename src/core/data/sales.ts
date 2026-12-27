import { getSupabase } from '@/core/supabase/client'

export type CartLine = {
  catalog_item_id: string
  quantity: number
  unit_price_minor_override?: number
  line_discount_minor?: number
}

export async function checkoutSale(input: {
  branchId: string
  customerId: string | null
  lines: CartLine[]
  paymentMethod: 'cash' | 'card' | 'transfer' | 'other'
  idempotencyKey: string
}) {
  const supabase = getSupabase()
  if (!supabase) return { saleId: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase.rpc('checkout_sale', {
    p_branch_id: input.branchId,
    p_customer_id: input.customerId,
    p_lines: input.lines,
    p_payment_method: input.paymentMethod,
    p_idempotency_key: input.idempotencyKey,
  })

  return {
    saleId: data as string | null,
    error: error?.message ?? null,
  }
}

export type SaleRow = {
  id: string
  total_minor: number
  discount_minor: number
  posted_at: string
  status: string
  payments: { method: string }[] | null
}

const PAYMENT_LABEL: Record<string, string> = {
  cash: 'Cash',
  card: 'Card',
  transfer: 'Transfer',
  other: 'Other',
}

/** Folio room charges delete payment rows in `pos_charge_to_room`. */
export function saleSettlementLabel(sale: SaleRow): string {
  if (!sale.payments?.length) return 'Guest folio'
  const methods = [...new Set(sale.payments.map((p) => p.method))]
  return methods.map((m) => PAYMENT_LABEL[m] ?? m).join(' · ')
}

export async function fetchRecentSales(branchId: string) {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('sales')
    .select('id, total_minor, discount_minor, posted_at, status, payments(method)')
    .eq('branch_id', branchId)
    .order('posted_at', { ascending: false })
    .limit(20)

  return { data: data as SaleRow[] | null, error: error?.message ?? null }
}