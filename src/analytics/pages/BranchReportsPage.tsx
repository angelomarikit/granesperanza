import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { BranchDashboardCharts } from '@/analytics/components/DashboardKpiCharts'
import {
  CountMetricCard,
  MoneyMetricCard,
  UnavailableMetrics,
} from '@/analytics/components/MetricGrid'
import {
  divisionKpiBars,
  fetchBranchDashboardSeries,
} from '@/analytics/data/dashboard-series'
import { fetchBranchKpiReport } from '@/analytics/data/reports'
import { defaultReportPeriod } from '@/analytics/lib/period'
import type { BranchKpiMetrics } from '@/analytics/types'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import type { BusinessDivision } from '@/types/domain'

function DivisionMetrics({
  division,
  m,
}: {
  division: BusinessDivision
  m: BranchKpiMetrics
}) {
  if (division === 'salon_clinic') {
    return (
      <>
        <CountMetricCard label="Appointments" value={m.appointments_total} />
        <CountMetricCard
          label="Completion rate"
          value={m.appointment_completion_rate}
          format="percent"
        />
        <CountMetricCard label="Repeat customers" value={m.repeat_customers} />
        <CountMetricCard label="Low stock SKUs" value={m.low_stock_skus} />
      </>
    )
  }
  if (division === 'reception_events') {
    return (
      <>
        <CountMetricCard label="Event inquiries" value={m.reception_inquiries} />
        <CountMetricCard label="Converted" value={m.reception_converted} />
        <CountMetricCard
          label="Conversion rate"
          value={m.inquiry_conversion_rate}
          format="percent"
        />
      </>
    )
  }
  return (
    <>
      <CountMetricCard label="Occupied room-nights" value={m.hotel_occupied_room_nights} />
      <CountMetricCard label="Available room-nights" value={m.hotel_available_room_nights} />
      <CountMetricCard
        label="Occupancy"
        value={m.hotel_occupancy_rate}
        format="percent"
      />
    </>
  )
}

export function BranchReportsPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const initial = useMemo(() => defaultReportPeriod(), [])
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)

  const reportQuery = useQuery({
    queryKey: ['branch-kpis', branch?.id, from, to],
    queryFn: () => fetchBranchKpiReport(branch!.id, from, to),
    enabled: Boolean(branch?.id && from && to),
  })

  const seriesQuery = useQuery({
    queryKey: ['dashboard-series', branch?.id, from, to],
    queryFn: () => fetchBranchDashboardSeries(branch!.id, from, to),
    enabled: Boolean(branch?.id && from && to),
  })

  if (branchLoading) return <LoadingState message="Loading workspace…" />
  if (!branch) {
    return (
      <EmptyState
        title="No branch selected"
        description="Choose a branch with report access to view KPIs."
      />
    )
  }

  const report = reportQuery.data?.data
  const err = reportQuery.data?.error ?? reportQuery.error?.message

  return (
    <div className="space-y-6">
      <PageHeader
        title="Branch reports"
        description={`KPIs for ${branch.name} reconcile to posted sales, refunds, payments, and expenses in the selected period.`}
      />
      <div className="flex flex-wrap gap-4 rounded-xl border border-[var(--color-border)] bg-white p-4">
        <Input label="From" name="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" name="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>

      {reportQuery.isLoading ? <LoadingState message="Loading KPIs…" /> : null}
      {err ? <ErrorState title="Could not load report" message={err} /> : null}

      {report && branch ? (
        <>
          <BranchDashboardCharts
            division={branch.division}
            series={seriesQuery.data?.data ?? []}
            seriesLoading={seriesQuery.isLoading}
            kpiBars={divisionKpiBars(branch.division, report.metrics)}
            showFinancialBars
          />
          <UnavailableMetrics items={report.unavailable} />
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase text-slate-600">Financial</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <MoneyMetricCard label="Net sales" minor={report.metrics.net_sales_minor} />
              <MoneyMetricCard label="Gross sales" minor={report.metrics.gross_sales_minor} />
              <MoneyMetricCard label="Refunds" minor={report.metrics.refunds_minor} />
              <MoneyMetricCard label="Discounts" minor={report.metrics.discounts_minor} />
              <MoneyMetricCard label="Collections" minor={report.metrics.collections_minor} />
              <MoneyMetricCard label="Operating expenses" minor={report.metrics.expenses_minor} />
              {report.metrics.payroll_net_minor != null ? (
                <MoneyMetricCard label="Payroll (net)" minor={report.metrics.payroll_net_minor} />
              ) : null}
              {report.metrics.operating_result_minor != null ? (
                <MoneyMetricCard
                  label="Operating result"
                  minor={report.metrics.operating_result_minor}
                  hint="Net sales − expenses − payroll. COGS excluded."
                />
              ) : null}
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase text-slate-600">
              {report.division.replace('_', ' ')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <DivisionMetrics
                division={report.division as BusinessDivision}
                m={report.metrics}
              />
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}