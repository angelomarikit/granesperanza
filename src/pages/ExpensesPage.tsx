import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { createExpense, fetchExpenses, sumExpensesMinor } from '@/core/data/expenses'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'
import { currentMonthBounds, formatManilaDate } from '@/lib/dates'
import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'

export function ExpensesPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const bounds = currentMonthBounds()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [expenseDate, setExpenseDate] = useState(bounds.to)

  const expensesQuery = useQuery({
    queryKey: ['expenses', branch?.id, bounds.from, bounds.to],
    queryFn: () => fetchExpenses(branch!.id, bounds.from, bounds.to),
    enabled: Boolean(branch?.id),
  })

  const totalQuery = useQuery({
    queryKey: ['expenses-total', branch?.id, bounds.from, bounds.to],
    queryFn: () => sumExpensesMinor(branch!.id, bounds.from, bounds.to),
    enabled: Boolean(branch?.id),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const amountMinor = parseMajorToMinor(amount)
      if (amountMinor == null) throw new Error('Invalid amount')
      const { error } = await createExpense(branch, {
        category,
        description,
        amountMinor,
        expenseDate,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Expense recorded', 'success')
      setCategory('')
      setDescription('')
      setAmount('')
      void queryClient.invalidateQueries({ queryKey: ['expenses', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['calendar', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const monthTotal = useMemo(() => totalQuery.data?.total ?? 0, [totalQuery.data?.total])

  if (branchLoading) return <LoadingState />
  if (!branch) return <EmptyState title="No workspace" description="Select a branch." />

  const rows = expensesQuery.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Expenses"
        description={`Operating expenses for ${branch.name}. Month total: ${formatMinorUnits(monthTotal)}.`}
      />

      <section className="max-w-xl space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <Input label="Category" name="category" value={category} onChange={(e) => setCategory(e.target.value)} />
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
        <EmptyState title="No expenses this month" description="Record branch expenses above." />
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
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">{formatManilaDate(row.expense_date)}</td>
                <td className="px-4 py-3">{row.category}</td>
                <td className="px-4 py-3">{row.description}</td>
                <td className="px-4 py-3 text-right">{formatMinorUnits(row.amount_minor)}</td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}