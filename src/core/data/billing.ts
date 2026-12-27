import type { QueryClient } from '@tanstack/react-query'
import { getSupabase } from '@/core/supabase/client'
import type { CartLine } from '@/core/data/sales'
import type { Database, Json } from '@/types/database.types'

export type BookingType = 'appointment' | 'event' | 'hotel'
export type BillingType = BookingType | 'sale'
export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'other'
export type PaymentKind = 'down_payment' | 'partial' | 'full'
export type PaymentStatus =
  | 'unpaid'
  | 'down_payment'
  | 'partial'
  | 'paid'
  | 'refunded'
  | 'unquoted'
  | 'voided'

export type BillingRef = { type: BillingType; id: string }

export type Financials = {
  total_minor: number | null
  received_minor: number
  refunded_minor: number
  net_paid_minor: number
  balance_minor: number | null
  credit_minor: number
  payment_status: PaymentStatus
  charged_to_room: boolean
  price_estimated: boolean
}

export type PaymentHistory = {
  id: string
  entry_type: 'receipt' | 'refund'
  kind: string
  amount_minor: number
  method: string | null
  description: string
  reference?: string | null
  created_at: string
}

export type BillingRecord = {
  type: BillingType
  id: string
  branch_id: string
  customer_id: string | null
  customer_name: string
  email: string | null
  phone: string | null
  title: string
  catalog_item_id?: string
  date: string
  end_date?: string
  check_out?: string
  start_at?: string | null
  end_at?: string | null
  status: string
  customer_note?: string | null
  other_note?: string | null
  booking_ref?: string | null
  extra_beds?: number
  folio_id?: string | null
  sale_id: string | null
  linked_type?: BillingType | null
  linked_id?: string | null
  settlement_type?: string
  financials: Financials
  can_cancel: boolean
  cancel_block: string | null
  can_pay: boolean
  can_finalize: boolean
  can_link_customer: boolean
  can_refund: boolean
  history?: PaymentHistory[]
  cancellation?: { reason: string; cancelled_at: string } | null
}

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: 'Unpaid',
  down_payment: 'Down payment',
  partial: 'Partial payment',
  paid: 'Paid',
  refunded: 'Refunded',
  unquoted: 'Awaiting quote',
  voided: 'Voided',
}

export const paymentMethodOptions: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'other', label: 'Other' },
]

type Functions = Database['public']['Functions']

export async function billingRpc<K extends keyof Functions>(
  name: K,
  args: Functions[K]['Args'],
): Promise<unknown> {
  const supabase = getSupabase()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase.rpc(name, args as never)
  if (error) throw new Error(error.message)
  return data
}

export async function fetchBillingDetail(ref: BillingRef): Promise<BillingRecord> {
  return (await billingRpc('get_billing_detail', {
    p_type: ref.type,
    p_id: ref.id,
  })) as BillingRecord
}

export async function fetchBranchBookings(
  branchId: string,
  options: {
    from?: string | null
    to?: string | null
    includeCancelled?: boolean
    search?: string
    limit?: number
    offset?: number
  } = {},
): Promise<{ items: BillingRecord[]; total: number }> {
  return (await billingRpc('list_branch_bookings', {
    p_branch_id: branchId,
    p_from: options.from ?? null,
    p_to: options.to ?? null,
    p_include_cancelled: options.includeCancelled ?? false,
    p_search: options.search?.trim() || null,
    p_limit: options.limit ?? 500,
    p_offset: options.offset ?? 0,
  })) as { items: BillingRecord[]; total: number }
}

export async function fetchCalendarBookings(branchId: string, from: string, to: string) {
  const items: BillingRecord[] = []
  let offset = 0
  for (;;) {
    const page = await fetchBranchBookings(branchId, {
      from,
      to,
      includeCancelled: true,
      limit: 500,
      offset,
    })
    items.push(...page.items)
    offset += page.items.length
    if (offset >= page.total || page.items.length === 0) break
  }
  return items
}

export async function fetchSalesBilling(branchId: string, ids: string[]) {
  if (ids.length === 0) return []
  return (await billingRpc('list_sales_billing', {
    p_branch_id: branchId,
    p_sale_ids: ids,
  })) as BillingRecord[]
}

export type PaymentInput = {
  amountMinor: number
  method: PaymentMethod
  kind: PaymentKind
  reference?: string
  idempotencyKey: string
}

export type PaymentResult = {
  payment_id?: string | null
  sale_id?: string | null
  duplicate?: boolean
}

export async function recordPayment(
  record: BillingRecord,
  input: PaymentInput,
): Promise<PaymentResult> {
  return (await billingRpc('record_billing_payment', {
    p_type: record.type,
    p_id: record.id,
    p_amount_minor: input.amountMinor,
    p_method: input.method,
    p_kind: input.kind,
    p_reference: input.reference?.trim() || null,
    p_idempotency_key: input.idempotencyKey,
    p_expected_total_minor: record.financials.total_minor,
  })) as PaymentResult
}

export async function finalizeBooking(
  ref: BillingRef,
  input: PaymentInput,
  lines: CartLine[] | null = null,
): Promise<PaymentResult> {
  return (await billingRpc('finalize_booking_sale', {
    p_type: ref.type,
    p_id: ref.id,
    p_lines: lines as unknown as Json,
    p_amount_minor: input.amountMinor,
    p_method: input.method,
    p_kind: input.kind,
    p_reference: input.reference?.trim() || null,
    p_idempotency_key: input.idempotencyKey,
  })) as PaymentResult
}

export async function checkoutWithPayment(input: {
  branchId: string
  customerId: string | null
  lines: CartLine[]
  method: PaymentMethod
  idempotencyKey: string
  amountMinor: number | null
  kind: PaymentKind
  reference?: string
}): Promise<PaymentResult> {
  return (await billingRpc('checkout_pos_sale', {
    p_branch_id: input.branchId,
    p_customer_id: input.customerId as string,
    p_lines: input.lines as unknown as Json,
    p_payment_method: input.method,
    p_idempotency_key: input.idempotencyKey,
    p_amount_minor: input.amountMinor,
    p_kind: input.kind,
    p_reference: input.reference?.trim() || null,
  })) as PaymentResult
}

export async function cancelBooking(ref: BillingRef, reason: string) {
  await billingRpc('cancel_scheduled_booking', {
    p_type: ref.type,
    p_id: ref.id,
    p_reason: reason,
  })
}

export function invalidateBilling(queryClient: QueryClient) {
  const keys = [
    'billing',
    'appointments',
    'event-inquiries',
    'hotel-stays',
    'hotel-allocation',
    'hotel-folio',
    'chargeable-stays',
    'sales',
    'inventory',
    'customers',
    'customer-spending',
    'pos-attachments',
    'calendar',
    'reports',
  ]
  return Promise.all(
    keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  )
}

export function bookingTypeForDivision(division: string | undefined): BookingType | null {
  if (division === 'salon_clinic') return 'appointment'
  if (division === 'reception_events') return 'event'
  if (division === 'hotel') return 'hotel'
  return null
}

export function isBillingType(value: string | null): value is BillingType {
  return value === 'appointment' || value === 'event' || value === 'hotel' || value === 'sale'
}
