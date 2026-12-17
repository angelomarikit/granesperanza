import { useQuery } from '@tanstack/react-query'
import { BedDouble, Calendar, Coins, PartyPopper, Receipt, Scissors } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'

import { BranchDashboardCharts } from '@/analytics/components/DashboardKpiCharts'
import {
  divisionKpiBars,
  fetchBranchDashboardSeries,
} from '@/analytics/data/dashboard-series'
import { fetchBranchKpiReport } from '@/analytics/data/reports'
import { defaultReportPeriod } from '@/analytics/lib/period'
import { useCapabilities } from '@/core/hooks/useCapabilities'
import { useWorkspace } from '@/core/scope/WorkspaceProvider'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { KpiStatCard } from '@/core/ui/KpiStatCard'
import { EmptyState, LoadingState } from '@/core/ui/PageStates'
import { PageHeader } from '@/core/ui/PageHeader'
import { divisionLabel } from '@/lib/division-label'
import { formatMinorUnits } from '@/lib/money'
import type { BusinessDivision } from '@/types/domain'

function divisionCards(
  division: BusinessDivision,
  metrics: {
    net_sales_minor: number
    collections_minor: number
    expenses_minor?: number
    appointments_total: number
    reception_inquiries: number
    hotel_occupied_room_nights: number
    hotel_occupancy_rate: number | null
  } | undefined,
  loading: boolean,
  branchesCount: number,
) {
  const money = (n: number | undefined) =>
    metrics ? formatMinorUnits(n ?? 0) : loading ? '…' : '—'

  const common = [
    <KpiStatCard
      key="sales"
      label="Net sales (MTD)"
      value={money(metrics?.net_sales_minor)}
      icon={Coins}
    />,
    <KpiStatCard
      key="collections"
      label="Collections (MTD)"
      value={money(metrics?.collections_minor)}
      icon={Coins}
    />,
    <KpiStatCard
      key="expenses"
      label="Expenses (MTD)"
      value={money(metrics?.expenses_minor)}
      icon={Receipt}
    />,
  ]

  if (division === 'salon_clinic') {
    return [
      ...common,
      <KpiStatCard
        key="appt"
        label="Appointments (MTD)"
        value={metrics ? String(metrics.appointments_total) : loading ? '…' : '—'}
        icon={Scissors}
      />,
      <KpiStatCard
        key="branches"
        label="Accessible branches"
        value={String(branchesCount)}
        icon={Calendar}
        sublabel="Your memberships"
      />,
    ]
  }
  if (division === 'reception_events') {
    return [
      ...common,
      <KpiStatCard
        key="inq"
        label="Event inquiries (MTD)"
        value={metrics ? String(metrics.reception_inquiries) : loading ? '…' : '—'}
        icon={PartyPopper}
      />,
      <KpiStatCard
        key="branches"
        label="Accessible branches"
        value={String(branchesCount)}
        icon={Calendar}
        sublabel="Your memberships"
      />,
    ]
  }
  return [
    ...common,
    <KpiStatCard
      key="occ"
      label="Room-nights (MTD)"
      value={metrics ? String(metrics.hotel_occupied_room_nights) : loading ? '…' : '—'}
      icon={BedDouble}
    />,
    <KpiStatCard
      key="rate"
      label="Occupancy"
      value={
        metrics?.hotel_occupancy_rate != null
          ? `${(metrics.hotel_occupancy_rate * 100).toFixed(0)}%`
          : loading
            ? '…'
            : '—'
      }
      icon={BedDouble}
      sublabel="In selected period"
    />,
  ]
}

export function InternalDashboardPage() {
  const { activeBranch, loading, branches } = useWorkspace()
  const { canBranchReports } = useCapabilities()
  const period = defaultReportPeriod()

  const seriesQuery = useQuery({
    queryKey: ['dashboard-series', activeBranch?.id, period.from, period.to],
    queryFn: () => fetchBranchDashboardSeries(activeBranch!.id, period.from, period.to),
    enabled: Boolean(activeBranch?.id),
  })

  const kpiQuery = useQuery({
    queryKey: ['branch-kpis', activeBranch?.id, period.from, period.to, 'dashboard'],
    queryFn: () => fetchBranchKpiReport(activeBranch!.id, period.from, period.to),
    enabled: Boolean(activeBranch?.id && canBranchReports),
  })

  const metrics = kpiQuery.data?.data?.metrics

  const kpiBars = useMemo(
    () =>
      activeBranch && metrics
        ? divisionKpiBars(activeBranch.division, metrics)
        : undefined,
    [activeBranch, metrics],
  )

  const series = seriesQuery.data?.data ?? []

  const seriesTotals = useMemo(
    () => ({
      net_sales_minor: series.reduce((s, d) => s + d.salesMinor, 0),
      collections_minor: series.reduce((s, d) => s + d.collectionsMinor, 0),
      expenses_minor: series.reduce((s, d) => s + d.expensesMinor, 0),
      appointments_total: series.reduce((s, d) => s + d.appointments, 0),
      reception_inquiries: series.reduce((s, d) => s + d.inquiries, 0),
      hotel_occupied_room_nights: series.reduce((s, d) => s + d.hotelNights, 0),
      hotel_occupancy_rate: null as number | null,
    }),
    [series],
  )

  const displayMetrics = canBranchReports && metrics ? metrics : seriesTotals

  if (loading) {
    return <LoadingState message="Loading overview…" />
  }

  if (!activeBranch) {
    return (
      <EmptyState
        title="No workspace access"
        description="Your account has no active branch memberships. An owner must assign access before you can use internal tools."
      />
    )
  }

  const cardsLoading = canBranchReports ? kpiQuery.isLoading : seriesQuery.isLoading

  return (
    <div className="space-y-8">
      <PageHeader
        display="serif"
        title={`${divisionLabel(activeBranch.division)} overview`}
        description={`Month-to-date performance for ${activeBranch.name}. Charts refresh from live branch data.`}
        actions={<Badge tone="neutral">{activeBranch.code}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {divisionCards(activeBranch.division, displayMetrics, cardsLoading, branches.length)}
      </div>

      <BranchDashboardCharts
        division={activeBranch.division}
        series={series}
        seriesLoading={seriesQuery.isLoading}
        kpiBars={kpiBars}
        showFinancialBars={canBranchReports && Boolean(metrics)}
      />

      {seriesQuery.data?.error ? (
        <p className="text-sm text-[var(--color-danger)]">{seriesQuery.data.error}</p>
      ) : null}

      {canBranchReports ? (
        <Link to="/internal/reports">
          <Button variant="secondary">Open branch reports</Button>
        </Link>
      ) : null}
    </div>
  )
}