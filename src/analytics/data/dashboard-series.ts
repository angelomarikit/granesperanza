import { addDays, eachDateKeyUntil } from '@/core/calendar/utils'
import { getSupabase } from '@/core/supabase/client'
import type { BusinessDivision } from '@/types/domain'

export type DashboardDayPoint = {
  date: string
  label: string
  salesMinor: number
  collectionsMinor: number
  expensesMinor: number
  appointments: number
  inquiries: number
  hotelNights: number
}

const MANILA = 'Asia/Manila'

function manilaDateKey(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: MANILA })
}

function shortLabel(dateKey: string) {
  return new Date(dateKey + 'T00:00:00Z').toLocaleDateString('en-PH', {
    timeZone: MANILA,
    month: 'short',
    day: 'numeric',
  })
}

function emptySeries(from: string, to: string): DashboardDayPoint[] {
  let d = from
  const out: DashboardDayPoint[] = []
  while (d <= to) {
    out.push({
      date: d,
      label: shortLabel(d),
      salesMinor: 0,
      collectionsMinor: 0,
      expensesMinor: 0,
      appointments: 0,
      inquiries: 0,
      hotelNights: 0,
    })
    d = addDays(d, 1)
  }
  return out
}

function tsRange(from: string, to: string) {
  return {
    fromIso: `${from}T00:00:00.000Z`,
    toExclusive: `${addDays(to, 1)}T00:00:00.000Z`,
  }
}

export async function fetchBranchDashboardSeries(
  branchId: string,
  from: string,
  to: string,
): Promise<{ data: DashboardDayPoint[] | null; error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { fromIso, toExclusive } = tsRange(from, to)
  const points = new Map(emptySeries(from, to).map((p) => [p.date, { ...p }]))

  const bump = (date: string, field: keyof Omit<DashboardDayPoint, 'date' | 'label'>, n: number) => {
    const row = points.get(date)
    if (row) row[field] = (row[field] as number) + n
  }

  const [salesRes, paymentsRes, apptRes, inquiryRes, expensesRes, staysRes] = await Promise.all([
    supabase
      .from('sales')
      .select('posted_at, total_minor')
      .eq('branch_id', branchId)
      .eq('status', 'posted')
      .gte('posted_at', fromIso)
      .lt('posted_at', toExclusive),
    supabase
      .from('payments')
      .select('created_at, amount_minor, sale_id')
      .eq('branch_id', branchId)
      .gte('created_at', fromIso)
      .lt('created_at', toExclusive),
    supabase
      .from('appointments')
      .select('start_at')
      .eq('branch_id', branchId)
      .neq('status', 'cancelled')
      .gte('start_at', fromIso)
      .lt('start_at', toExclusive),
    supabase
      .from('event_inquiries')
      .select('created_at')
      .eq('branch_id', branchId)
      .gte('created_at', fromIso)
      .lt('created_at', toExclusive),
    supabase
      .from('expenses')
      .select('expense_date, amount_minor')
      .eq('branch_id', branchId)
      .gte('expense_date', from)
      .lte('expense_date', to),
    supabase
      .from('hotel_stays')
      .select('check_in, check_out, status')
      .eq('branch_id', branchId)
      .neq('status', 'cancelled'),
  ])

  const firstError =
    salesRes.error?.message ??
    paymentsRes.error?.message ??
    apptRes.error?.message ??
    inquiryRes.error?.message ??
    staysRes.error?.message

  if (firstError) return { data: null, error: firstError }

  if (!expensesRes.error) {
    for (const row of expensesRes.data ?? []) {
      bump(row.expense_date, 'expensesMinor', row.amount_minor ?? 0)
    }
  }

  for (const row of salesRes.data ?? []) {
    bump(manilaDateKey(row.posted_at), 'salesMinor', row.total_minor ?? 0)
  }

  for (const row of paymentsRes.data ?? []) {
    bump(manilaDateKey(row.created_at), 'collectionsMinor', row.amount_minor ?? 0)
  }

  for (const row of apptRes.data ?? []) {
    bump(manilaDateKey(row.start_at), 'appointments', 1)
  }

  for (const row of inquiryRes.data ?? []) {
    bump(manilaDateKey(row.created_at), 'inquiries', 1)
  }

  for (const stay of staysRes.data ?? []) {
    for (const night of eachDateKeyUntil(stay.check_in, stay.check_out)) {
      if (night >= from && night <= to) bump(night, 'hotelNights', 1)
    }
  }

  return { data: [...points.values()], error: null }
}

/** Consolidated daily sales across all branches visible to the caller (owner). */
export async function fetchOrgSalesSeries(
  from: string,
  to: string,
): Promise<{ data: DashboardDayPoint[] | null; error: string | null }> {
  const supabase = getSupabase()
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { fromIso, toExclusive } = tsRange(from, to)
  const points = new Map(emptySeries(from, to).map((p) => [p.date, { ...p }]))

  const { data, error } = await supabase
    .from('sales')
    .select('posted_at, total_minor')
    .eq('status', 'posted')
    .gte('posted_at', fromIso)
    .lt('posted_at', toExclusive)

  if (error) return { data: null, error: error.message }

  for (const row of data ?? []) {
    const key = manilaDateKey(row.posted_at)
    const pt = points.get(key)
    if (pt) pt.salesMinor += row.total_minor ?? 0
  }

  return { data: [...points.values()], error: null }
}

export type KpiBarItem = { name: string; value: number }

export function divisionKpiBars(
  division: BusinessDivision,
  metrics: {
    gross_sales_minor: number
    net_sales_minor: number
    collections_minor: number
    expenses_minor: number
    appointments_total: number
    appointments_completed: number
    reception_inquiries: number
    reception_converted: number
    hotel_occupied_room_nights: number
    hotel_occupancy_rate: number | null
  },
): KpiBarItem[] {
  const php = (minor: number) => minor / 100

  const financial: KpiBarItem[] = [
    { name: 'Net sales', value: php(metrics.net_sales_minor) },
    { name: 'Collections', value: php(metrics.collections_minor) },
    { name: 'Gross sales', value: php(metrics.gross_sales_minor) },
    { name: 'Expenses', value: php(metrics.expenses_minor) },
  ]

  if (division === 'salon_clinic') {
    return [
      ...financial,
      { name: 'Appointments', value: metrics.appointments_total },
      { name: 'Completed', value: metrics.appointments_completed },
    ]
  }
  if (division === 'reception_events') {
    return [
      ...financial,
      { name: 'Inquiries', value: metrics.reception_inquiries },
      { name: 'Converted', value: metrics.reception_converted },
    ]
  }
  return [
    ...financial,
    { name: 'Room-nights', value: metrics.hotel_occupied_room_nights },
    {
      name: 'Occupancy %',
      value: metrics.hotel_occupancy_rate != null ? metrics.hotel_occupancy_rate * 100 : 0,
    },
  ]
}