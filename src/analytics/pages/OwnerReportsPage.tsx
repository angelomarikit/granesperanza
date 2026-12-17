import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  BedDouble,
  Calendar,
  Coins,
  Package,
  Wallet,
} from 'lucide-react'

import { RevenueTrendChart, withChartMoneyFields } from '@/analytics/components/DashboardKpiCharts'
import { fetchOrgSalesSeries } from '@/analytics/data/dashboard-series'
import { fetchOrgRecentExpenses } from '@/core/data/expenses'
import { fetchOwnerKpiReport } from '@/analytics/data/reports'
import { defaultReportPeriod } from '@/analytics/lib/period'
import { useCapabilities } from '@/core/hooks/useCapabilities'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Card } from '@/core/ui/Card'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { KpiStatCard } from '@/core/ui/KpiStatCard'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { formatManilaDate } from '@/lib/dates'
import { formatMinorUnits } from '@/lib/money'

export function OwnerReportsPage() {
  const { canOwnerConsolidated, canOwnerProfit, loading: capsLoading } = useCapabilities()
  const initial = useMemo(() => defaultReportPeriod(), [])
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [includeProfit, setIncludeProfit] = useState(false)

  const reportQuery = useQuery({
    queryKey: ['owner-kpis', from, to, includeProfit],
    queryFn: () => fetchOwnerKpiReport(from, to, includeProfit),
    enabled: canOwnerConsolidated && Boolean(from && to),
  })

  const orgSeriesQuery = useQuery({
    queryKey: ['org-sales-series', from, to],
    queryFn: () => fetchOrgSalesSeries(from, to),
    enabled: canOwnerConsolidated && Boolean(from && to),
  })

  const orgExpensesQuery = useQuery({
    queryKey: ['org-recent-expenses'],
    queryFn: () => fetchOrgRecentExpenses(25),
    enabled: canOwnerConsolidated,
  })

  if (capsLoading) return <LoadingState message="Checking access…" />

  if (!canOwnerConsolidated) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Owner overview unavailable"
          message="Your role does not include reports.owner_consolidated."
        />
        <Link to="/internal/reports">
          <Button variant="secondary">Branch reports</Button>
        </Link>
      </div>
    )
  }

  const report = reportQuery.data?.data
  const err = reportQuery.data?.error ?? reportQuery.error?.message
  const totals = report?.totals

  const chartData =
    report?.branches.map((b) => ({
      name: b.branch_name,
      revenue: b.metrics.net_sales_minor / 100,
    })) ?? []

  const lowStockTotal =
    report?.branches.reduce((sum, b) => sum + b.metrics.low_stock_skus, 0) ?? 0

  return (
    <div className="space-y-8">
      <PageHeader
        display="serif"
        title="Owner Overview"
        description="Gran Esperanza Business OS · Consolidated performance across all businesses (reconciled to posted sales and expenses)."
        actions={<Badge tone="neutral">All businesses</Badge>}
      />

      <div className="flex flex-wrap items-end gap-4">
        <Input label="From" name="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" name="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        {canOwnerProfit ? (
          <label className="flex items-center gap-2 pb-2 text-sm text-[var(--color-text-muted)]">
            <input
              type="checkbox"
              checked={includeProfit}
              onChange={(e) => setIncludeProfit(e.target.checked)}
            />
            Include payroll &amp; operating result
          </label>
        ) : null}
      </div>

      {reportQuery.isLoading ? <LoadingState message="Loading consolidated KPIs…" /> : null}
      {err ? <ErrorState message={err} /> : null}

      {report && totals ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiStatCard
              label="Net sales"
              value={formatMinorUnits(totals.net_sales_minor)}
              icon={Coins}
              sublabel={`${from} – ${to}`}
            />
            <KpiStatCard
              label="Collections"
              value={formatMinorUnits(totals.collections_minor)}
              icon={Wallet}
            />
            <KpiStatCard
              label="Expenses"
              value={formatMinorUnits(totals.expenses_minor)}
              icon={Calendar}
            />
            <KpiStatCard
              label="Reception inquiries"
              value={String(totals.reception_inquiries)}
              icon={Calendar}
            />
            <KpiStatCard
              label="Hotel occupancy"
              value={
                totals.hotel_occupancy_rate != null
                  ? `${(totals.hotel_occupancy_rate * 100).toFixed(0)}%`
                  : '—'
              }
              icon={BedDouble}
              sublabel="Room-nights in period"
            />
            <KpiStatCard
              label="Low stock SKUs"
              value={String(lowStockTotal)}
              icon={Package}
            />
            {includeProfit && totals.payroll_net_minor != null ? (
              <KpiStatCard
                label="Payroll (net)"
                value={formatMinorUnits(totals.payroll_net_minor)}
                icon={Wallet}
              />
            ) : null}
          </div>

          <RevenueTrendChart
            data={withChartMoneyFields(orgSeriesQuery.data?.data ?? [])}
            loading={orgSeriesQuery.isLoading}
          />

          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2" padding="default">
              <h2 className="font-display text-lg font-semibold">Revenue by operational unit</h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Net sales by branch for selected period (PHP, major units).
              </p>
              <div className="mt-6 h-72 w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dd" />
                      <XAxis type="number" tickFormatter={(v) => `₱${v}`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(v) =>
                          `₱${Number(v).toLocaleString('en-PH')}`
                        }
                      />
                      <Bar dataKey="revenue" fill="#65734d" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState title="No sales data" description="No posted sales in this period." />
                )}
              </div>
            </Card>
            <Card padding="default">
              <h2 className="font-display text-lg font-semibold">Alerts</h2>
              <ul className="mt-4 space-y-4 text-sm">
                <li className="flex gap-3 rounded-[10px] border border-[var(--color-border)] p-3">
                  <Package className="h-5 w-5 shrink-0 text-[var(--color-champagne)]" />
                  <div>
                    <p className="font-medium">Low stock</p>
                    <p className="text-[var(--color-text-muted)]">
                      {lowStockTotal} SKUs below threshold org-wide.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3 rounded-[10px] border border-[var(--color-border)] p-3">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-medium">COGS / gross profit</p>
                    <p className="text-[var(--color-text-muted)]">
                      {report.unavailable?.[0]?.reason ?? 'Unavailable until unit costs are set.'}
                    </p>
                  </div>
                </li>
                <li className="flex gap-3 rounded-[10px] border border-[var(--color-border)] p-3">
                  <Calendar className="h-5 w-5 shrink-0 text-[var(--color-olive)]" />
                  <div>
                    <p className="font-medium">Daily revenue trend</p>
                    <p className="text-[var(--color-text-muted)]">
                      Shown above — consolidated posted sales by day.
                    </p>
                  </div>
                </li>
              </ul>
            </Card>
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Recent expenses (all units)</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Live from branch expense registers — same data as POS quick expense and branch reports.
                </p>
              </div>
              <Link to="/internal/expenses">
                <Button variant="secondary" type="button">
                  Record expense (branch)
                </Button>
              </Link>
            </div>
            {orgExpensesQuery.isLoading ? (
              <LoadingState message="Loading expenses…" />
            ) : orgExpensesQuery.data?.error ? (
              <ErrorState message={orgExpensesQuery.data.error} />
            ) : (orgExpensesQuery.data?.data ?? []).length === 0 ? (
              <EmptyState title="No expenses recorded" description="Staff can post from POS or Expenses." />
            ) : (
              <DataTable>
                <DataTableHead>
                  <tr className="bg-[var(--color-espresso)] text-left text-white">
                    <th className="px-4 py-3 text-sm font-semibold">Date</th>
                    <th className="px-4 py-3 text-sm font-semibold">Unit</th>
                    <th className="px-4 py-3 text-sm font-semibold">Category</th>
                    <th className="px-4 py-3 text-sm font-semibold">Description</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">Amount</th>
                  </tr>
                </DataTableHead>
                <DataTableBody>
                  {(orgExpensesQuery.data?.data ?? []).map((row) => (
                    <tr key={row.id} className="border-t border-[var(--color-border)]">
                      <td className="px-4 py-3 text-sm">{formatManilaDate(row.expense_date)}</td>
                      <td className="px-4 py-3 text-sm">{row.branch_name}</td>
                      <td className="px-4 py-3 text-sm">{row.category}</td>
                      <td className="px-4 py-3 text-sm">{row.description}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium">
                        {formatMinorUnits(row.amount_minor)}
                      </td>
                    </tr>
                  ))}
                </DataTableBody>
              </DataTable>
            )}
          </section>

          <section>
            <h2 className="font-display text-lg font-semibold">Operational units</h2>
            <DataTable className="mt-4">
              <DataTableHead>
                <tr className="bg-[var(--color-espresso)] text-left text-white">
                  <th className="px-4 py-3 text-sm font-semibold">Unit</th>
                  <th className="px-4 py-3 text-sm font-semibold">Division</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">Net sales</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold">Expenses</th>
                </tr>
              </DataTableHead>
              <DataTableBody>
                {report.branches.map((row) => (
                  <tr key={row.branch_id} className="border-t border-[var(--color-border)]">
                    <td className="px-4 py-3 font-medium">{row.branch_name}</td>
                    <td className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
                      {row.division}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatMinorUnits(row.metrics.net_sales_minor)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatMinorUnits(row.metrics.expenses_minor)}
                    </td>
                  </tr>
                ))}
              </DataTableBody>
            </DataTable>
          </section>
        </>
      ) : null}
    </div>
  )
}