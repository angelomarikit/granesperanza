import type { ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { DashboardDayPoint, KpiBarItem } from '@/analytics/data/dashboard-series'
import { Card } from '@/core/ui/Card'
import { EmptyState } from '@/core/ui/PageStates'
import type { BusinessDivision } from '@/types/domain'

const OLIVE = '#65734d'
const CHAMPAGNE = '#b69b72'
const BLUE = '#4285f4'

function ChartShell({
  title,
  description,
  children,
  className,
}: {
  title: string
  description: string
  children: ReactNode
  className?: string
}) {
  return (
    <Card padding="default" className={className}>
      <h2 className="font-display text-lg font-semibold text-[var(--color-espresso)]">{title}</h2>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{description}</p>
      <div className="mt-6 h-64 w-full min-w-0 sm:h-72">{children}</div>
    </Card>
  )
}

function pesoTick(v: number) {
  return `₱${v.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`
}

export function RevenueTrendChart({
  data,
  loading,
}: {
  data: DashboardDayPoint[]
  loading?: boolean
}) {
  const hasSales = data.some(
    (d) => d.salesMinor > 0 || d.collectionsMinor > 0 || d.expensesMinor > 0,
  )

  return (
    <ChartShell
      title="Revenue & collections"
      description="Daily sales, collections, and operating expenses (PHP, Asia/Manila)."
    >
      {loading ? (
        <p className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
          Loading trend…
        </p>
      ) : hasSales ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={OLIVE} stopOpacity={0.35} />
                <stop offset="95%" stopColor={OLIVE} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dd" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={pesoTick} width={56} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v, name) => [
                pesoTick(Number(v)),
                name === 'salesPhp'
                  ? 'Net sales'
                  : name === 'collectionsPhp'
                    ? 'Collections'
                    : 'Expenses',
              ]}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="salesPhp"
              name="Net sales"
              stroke={OLIVE}
              fill="url(#salesFill)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="collectionsPhp"
              name="Collections"
              stroke={CHAMPAGNE}
              fill="transparent"
              strokeWidth={2}
              strokeDasharray="4 4"
            />
            <Area
              type="monotone"
              dataKey="expensesPhp"
              name="Expenses"
              stroke="#9f3d3d"
              fill="transparent"
              strokeWidth={2}
              strokeDasharray="2 3"
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState
          title="No revenue yet"
          description="Post sales from POS to see the daily trend."
        />
      )}
    </ChartShell>
  )
}

export function DivisionActivityChart({
  division,
  data,
  loading,
}: {
  division: BusinessDivision
  data: DashboardDayPoint[]
  loading?: boolean
}) {
  const config =
    division === 'salon_clinic'
      ? {
          title: 'Appointments',
          description: 'Scheduled visits per day (excluding cancelled).',
          dataKey: 'appointments' as const,
          color: BLUE,
          empty: 'Schedule appointments to see activity.',
        }
      : division === 'reception_events'
        ? {
            title: 'Event inquiries',
            description: 'New inquiries captured per day.',
            dataKey: 'inquiries' as const,
            color: CHAMPAGNE,
            empty: 'Log event inquiries to see activity.',
          }
        : {
            title: 'Occupied room-nights',
            description: 'Nightly occupancy across confirmed stays.',
            dataKey: 'hotelNights' as const,
            color: OLIVE,
            empty: 'Book stays to see occupancy.',
          }

  const hasData = data.some((d) => d[config.dataKey] > 0)

  return (
    <ChartShell title={config.title} description={config.description}>
      {loading ? (
        <p className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
          Loading…
        </p>
      ) : hasData ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dd" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} width={32} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey={config.dataKey} fill={config.color} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState title="No activity yet" description={config.empty} />
      )}
    </ChartShell>
  )
}

export function PeriodKpiBarChart({
  title,
  description,
  items,
  className,
}: {
  title: string
  description: string
  items: KpiBarItem[]
  className?: string
}) {
  const data = items.filter((i) => i.value > 0)
  const isMoney = items.some((i) =>
    ['Net sales', 'Collections', 'Gross sales', 'Expenses'].includes(i.name),
  )

  return (
    <ChartShell title={title} description={description} className={className}>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} layout="vertical" margin={{ left: 4, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dd" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v) =>
                isMoney && typeof v === 'number' ? pesoTick(v) : String(v)
              }
              tick={{ fontSize: 11 }}
            />
            <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(v) =>
                isMoney ? pesoTick(Number(v)) : Number(v).toLocaleString('en-PH')
              }
            />
            <Bar dataKey="value" fill={OLIVE} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState title="No KPI data" description="Metrics appear when activity is recorded." />
      )}
    </ChartShell>
  )
}

/** Map series rows for Recharts (PHP major units). */
export function withChartMoneyFields(data: DashboardDayPoint[]) {
  return data.map((d) => ({
    ...d,
    salesPhp: d.salesMinor / 100,
    collectionsPhp: d.collectionsMinor / 100,
    expensesPhp: d.expensesMinor / 100,
  }))
}

export function ExpensesTrendChart({
  data,
  loading,
}: {
  data: ReturnType<typeof withChartMoneyFields>
  loading?: boolean
}) {
  const hasData = data.some((d) => d.expensesMinor > 0)

  return (
    <ChartShell
      title="Operating expenses"
      description="Daily expenses recorded for this branch (PHP, Asia/Manila)."
    >
      {loading ? (
        <p className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">
          Loading trend…
        </p>
      ) : hasData ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dd" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tickFormatter={pesoTick} width={56} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => pesoTick(Number(v))} />
            <Bar dataKey="expensesPhp" name="Expenses" fill={CHAMPAGNE} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState
          title="No expenses yet"
          description="Record costs from POS → Expenses to see the daily trend."
        />
      )}
    </ChartShell>
  )
}

export function BranchDashboardCharts({
  division,
  series,
  seriesLoading,
  kpiBars,
}: {
  division: BusinessDivision
  series: DashboardDayPoint[]
  seriesLoading?: boolean
  kpiBars?: KpiBarItem[]
}) {
  const chartData = withChartMoneyFields(series)

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <RevenueTrendChart data={chartData} loading={seriesLoading} />
      <DivisionActivityChart division={division} data={series} loading={seriesLoading} />
      <ExpensesTrendChart data={chartData} loading={seriesLoading} />
      {kpiBars && kpiBars.length > 0 ? (
        <PeriodKpiBarChart
          className="xl:col-span-2"
          title="Period KPI snapshot"
          description="Month-to-date totals for your branch (reconciled when report access is enabled)."
          items={kpiBars}
        />
      ) : null}
    </div>
  )
}