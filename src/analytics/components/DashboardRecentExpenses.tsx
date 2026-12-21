import { Link } from 'react-router-dom'

import type { ExpenseRow } from '@/core/data/expenses'
import { Card } from '@/core/ui/Card'
import { EmptyState, LoadingState } from '@/core/ui/PageStates'
import { formatManilaDate } from '@/lib/dates'
import { formatMinorUnits } from '@/lib/money'

export function DashboardRecentExpenses({
  rows,
  loading,
  branchName,
}: {
  rows: ExpenseRow[]
  loading?: boolean
  branchName: string
}) {
  return (
    <Card padding="default">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--color-espresso)]">
            Recent expenses
          </h2>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Latest postings for {branchName} — same data as POS Expenses and reports.
          </p>
        </div>
        <Link
          to="/internal/pos/expenses"
          className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
        >
          Add expense →
        </Link>
      </div>
      <div className="mt-4">
        {loading ? (
          <LoadingState message="Loading expenses…" />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No expenses this period"
            description="Use POS → Expenses to record operating costs."
          />
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {rows.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{row.description}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatManilaDate(row.expense_date)} · {row.category}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums font-semibold">
                  {formatMinorUnits(row.amount_minor)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}