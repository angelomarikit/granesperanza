export type ReportPeriod = {
  from: string
  to: string
}

export type UnavailableMetric = {
  key: string
  reason: string
}

export type BranchKpiMetrics = {
  gross_sales_minor: number
  discounts_minor: number
  refunds_minor: number
  net_sales_minor: number
  collections_minor: number
  expenses_minor: number
  payroll_net_minor: number | null
  operating_result_minor: number | null
  appointments_total: number
  appointments_completed: number
  appointment_completion_rate: number | null
  reception_inquiries: number
  reception_converted: number
  inquiry_conversion_rate: number | null
  hotel_occupied_room_nights: number
  hotel_available_room_nights: number
  hotel_occupancy_rate: number | null
  low_stock_skus: number
  repeat_customers: number
}

export type BranchKpiReport = {
  scope: 'branch'
  organization_id: string
  branch_id: string
  branch_code: string
  branch_name: string
  division: string
  period: ReportPeriod
  definitions: Record<string, string>
  metrics: BranchKpiMetrics
  unavailable: UnavailableMetric[]
}

export type OwnerBranchRow = {
  branch_id: string
  branch_code: string
  branch_name: string
  division: string
  metrics: BranchKpiMetrics
}

export type OwnerKpiReport = {
  scope: 'organization'
  organization_id: string
  period: ReportPeriod
  include_profit: boolean
  totals: BranchKpiMetrics
  branches: OwnerBranchRow[]
  unavailable: UnavailableMetric[]
}