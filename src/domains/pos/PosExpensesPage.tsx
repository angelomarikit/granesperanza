import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { sumExpensesMinor } from '@/core/data/expenses'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { useQuery } from '@tanstack/react-query'
import { BranchExpenseRegister } from '@/domains/pos/BranchExpenseRegister'
import { PosOperationsHeader } from '@/domains/pos/PosOperationsHeader'
import { posProfileForDivision } from '@/domains/pos/pos-division-config'
import { currentMonthBounds } from '@/lib/dates'
import { divisionLabel } from '@/lib/division-label'

export function PosExpensesPage() {
  const { branch } = useActiveBranch()
  const bounds = currentMonthBounds()
  const profile = useMemo(
    () => (branch ? posProfileForDivision(branch.division) : null),
    [branch],
  )

  const totalQuery = useQuery({
    queryKey: ['expenses-total', branch?.id, bounds.from, bounds.to],
    queryFn: () => sumExpensesMinor(branch!.id, bounds.from, bounds.to),
    enabled: Boolean(branch?.id),
  })

  if (!branch || !profile) return null

  const expenseProfile = {
    ...profile,
    title: `${profile.title} · Expenses`,
    subtitle: `Operating costs for ${divisionLabel(branch.division)} at ${branch.name}. Recorded expenses update dashboards and owner reports.`,
  }

  return (
    <div className="space-y-5">
      <PosOperationsHeader
        profile={expenseProfile}
        branchName={branch.name}
        totalMinor={totalQuery.data?.total ?? 0}
        showAllocationLink={branch.division === 'hotel'}
      />
      <p className="text-sm">
        <Link
          to="/internal/pos"
          className="font-semibold text-[var(--hotel-primary,var(--color-primary))] hover:underline"
        >
          ← Back to checkout
        </Link>
        {' · '}
        <Link
          to="/internal/expenses"
          className="text-[var(--color-text-muted)] hover:underline"
        >
          Legacy expenses page
        </Link>
      </p>
      <BranchExpenseRegister branch={branch} variant="pos" />
    </div>
  )
}