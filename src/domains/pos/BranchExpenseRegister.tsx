import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { createExpense, fetchExpenses, sumExpensesMinor } from '@/core/data/expenses'
import { useCapabilities } from '@/core/hooks/useCapabilities'
import type { BranchWithDivision } from '@/types/domain'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { Select } from '@/core/ui/Select'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'
import { posExpenseCategories } from '@/domains/pos/pos-division-config'
import { currentMonthBounds, formatManilaDate } from '@/lib/dates'
import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'
import { divisionLabel } from '@/lib/division-label'
import { cn } from '@/lib/utils'

export function BranchExpenseRegister({
  branch,
  variant = 'default',
}: {
  branch: BranchWithDivision
  variant?: 'default' | 'pos'
}) {
  const bounds = currentMonthBounds()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const { has } = useCapabilities()
  const canRecord = has('module.expenses.record') || has('module.expenses.manage')

  const categories = posExpenseCategories(branch.division)
  const [category, setCategory] = useState(categories[0] ?? 'General')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(bounds.to)
  const [monthFrom, setMonthFrom] = useState(bounds.from)
  const [monthTo, setMonthTo] = useState(bounds.to)

  const expensesQuery = useQuery({
    queryKey: ['expenses', branch.id, monthFrom, monthTo],
    queryFn: () => fetchExpenses(branch.id, monthFrom, monthTo),
    enabled: Boolean(branch.id && canRecord),
  })

  const totalQuery = useQuery({
    queryKey: ['expenses-total', branch.id, monthFrom, monthTo],
    queryFn: () => sumExpensesMinor(branch.id, monthFrom, monthTo),
    enabled: Boolean(branch.id && canRecord),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const amountMinor = parseMajorToMinor(amount)
      if (amountMinor == null || amountMinor <= 0) throw new Error('Invalid amount')
      if (!description.trim()) throw new Error('Description is required')
      const { error } = await createExpense(branch, {
        category,
        description,
        amountMinor,
        expenseDate,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Expense recorded for ' + branch.name, 'success')
      setDescription('')
      setAmount('')
      void queryClient.invalidateQueries({ queryKey: ['expenses', branch.id] })
      void queryClient.invalidateQueries({ queryKey: ['expenses-total', branch.id] })
      void queryClient.invalidateQueries({ queryKey: ['branch-kpis', branch.id] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-series', branch.id] })
      void queryClient.invalidateQueries({ queryKey: ['calendar', branch.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const periodTotal = useMemo(() => totalQuery.data?.total ?? 0, [totalQuery.data?.total])
  const rows = expensesQuery.data?.data ?? []

  const panelClass = cn(
    'space-y-4 rounded-[10px] p-4 sm:p-6',
    variant === 'pos'
      ? 'hotel-ops-card hotel-ops-card-accent'
      : 'border border-[var(--color-border)] bg-white',
  )

  if (!canRecord) {
    return (
      <EmptyState
        title="Expense access required"
        description="Your role cannot record expenses. Ask a manager to grant module.expenses.record or use the full Expenses module."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div
        className={cn(
          'rounded-[10px] border px-4 py-3 text-sm',
          variant === 'pos'
            ? 'border-[var(--hotel-gold-ring)] bg-[var(--hotel-gold-light)] text-[var(--hotel-text)]'
            : 'border-[var(--color-border)] bg-[var(--color-ivory)]',
        )}
      >
        <p className="font-semibold">{divisionLabel(branch.division)} · {branch.name}</p>
        <p className="text-[var(--color-text-muted)]">
          Expenses post to this branch only and flow into branch reports and owner overview.
        </p>
        <p className="mt-1 tabular-nums font-semibold">
          Period total: {formatMinorUnits(periodTotal)}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Input label="From" name="from" type="date" value={monthFrom} onChange={(e) => setMonthFrom(e.target.value)} />
        <Input label="To" name="to" type="date" value={monthTo} onChange={(e) => setMonthTo(e.target.value)} />
      </div>

      <section className={cn(panelClass, 'max-w-xl')}>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Add expense
        </h2>
        <Select
          label="Category"
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <Input
          label="Description"
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Input
          label="Amount (PHP)"
          name="amount"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Expense date"
          name="expenseDate"
          type="date"
          value={expenseDate}
          onChange={(e) => setExpenseDate(e.target.value)}
        />
        <Button type="button" disabled={createMutation.isPending} onClick={() => createMutation.mutate()}>
          Save expense
        </Button>
      </section>

      {expensesQuery.isLoading ? (
        <LoadingState />
      ) : expensesQuery.data?.error ? (
        <ErrorState message={expensesQuery.data.error} />
      ) : rows.length === 0 ? (
        <EmptyState title="No expenses in this period" description="Record operating costs for this business above." />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-black/[0.02]">
                <td className="px-4 py-3">{formatManilaDate(row.expense_date)}</td>
                <td className="px-4 py-3">{row.category}</td>
                <td className="px-4 py-3">{row.description}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMinorUnits(row.amount_minor)}</td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}