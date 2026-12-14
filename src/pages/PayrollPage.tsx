import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

import {
  addPayrollLine,
  approvePayrollRun,
  createPayrollRun,
  fetchPayrollLines,
  fetchPayrollRuns,
} from '@/core/data/payroll'
import { fetchBranchStaff, staffLabel } from '@/core/data/staff'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { formatManilaDate } from '@/lib/dates'
import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'

export function PayrollPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')
  const [selectedRunId, setSelectedRunId] = useState('')
  const [staffUserId, setStaffUserId] = useState('')
  const [gross, setGross] = useState('')
  const [deductions, setDeductions] = useState('0')

  const runsQuery = useQuery({
    queryKey: ['payroll-runs', branch?.id],
    queryFn: () => fetchPayrollRuns(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const staffQuery = useQuery({
    queryKey: ['staff', branch?.id],
    queryFn: () => fetchBranchStaff(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const linesQuery = useQuery({
    queryKey: ['payroll-lines', selectedRunId],
    queryFn: () => fetchPayrollLines(selectedRunId),
    enabled: Boolean(selectedRunId),
  })

  const createRunMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!periodStart || !periodEnd) throw new Error('Set period dates')
      const result = await createPayrollRun(branch, { periodStart, periodEnd })
      if (result.error) throw new Error(result.error)
      return result.data?.id
    },
    onSuccess: (id) => {
      push('Draft payroll run created', 'success')
      if (id) setSelectedRunId(id)
      void queryClient.invalidateQueries({ queryKey: ['payroll-runs', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const addLineMutation = useMutation({
    mutationFn: async () => {
      if (!branch || !selectedRunId) throw new Error('Select a draft run')
      const grossMinor = parseMajorToMinor(gross)
      const dedMinor = parseMajorToMinor(deductions || '0') ?? 0
      if (grossMinor == null) throw new Error('Invalid gross amount')
      const { error } = await addPayrollLine(branch, {
        payrollRunId: selectedRunId,
        staffUserId,
        grossMinor,
        deductionsMinor: dedMinor,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Payroll line added', 'success')
      setGross('')
      void queryClient.invalidateQueries({ queryKey: ['payroll-lines', selectedRunId] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRunId) throw new Error('Select a run')
      const { error } = await approvePayrollRun(selectedRunId)
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Payroll run approved', 'success')
      void queryClient.invalidateQueries({ queryKey: ['payroll-runs', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch) return <EmptyState title="No workspace" description="Select a branch." />

  const runs = runsQuery.data?.data ?? []
  const selectedRun = runs.find((r) => r.id === selectedRunId)
  const staff = staffQuery.data?.data ?? []
  const staffMap = new Map<string, string>(
    staff.map((s) => [s.user_id, staffLabel(s)] as const),
  )
  const lines = linesQuery.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Payroll"
        description="Draft runs and manual line snapshots. Approval requires payroll.approve and writes audit_log."
      />

      {runsQuery.data?.error ? (
        <ErrorState message={runsQuery.data.error} />
      ) : null}

      <section className="grid gap-6 lg:grid-cols-2">
        <FormCard title="New draft run">
          <Input
            label="Period start"
            name="periodStart"
            type="date"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
          />
          <Input
            label="Period end"
            name="periodEnd"
            type="date"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
          />
          <Button type="button" disabled={createRunMutation.isPending} onClick={() => createRunMutation.mutate()}>
            Create draft run
          </Button>
        </FormCard>

        <FormCard title="Add line to draft">
          <Select
            label="Payroll run"
            name="run"
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            options={[
              { value: '', label: 'Select draft…' },
              ...runs.filter((r) => r.status === 'draft').map((r) => ({
                value: r.id,
                label: `${formatManilaDate(r.period_start)} – ${formatManilaDate(r.period_end)}`,
              })),
            ]}
          />
          <Select
            label="Staff"
            name="staff"
            value={staffUserId}
            onChange={(e) => setStaffUserId(e.target.value)}
            options={[
              { value: '', label: 'Select…' },
              ...staff.map((s) => ({ value: s.user_id, label: staffLabel(s) })),
            ]}
          />
          <Input label="Gross (PHP)" name="gross" value={gross} onChange={(e) => setGross(e.target.value)} />
          <Input
            label="Deductions (PHP)"
            name="deductions"
            value={deductions}
            onChange={(e) => setDeductions(e.target.value)}
          />
          <Button
            type="button"
            variant="secondary"
            disabled={!selectedRun || selectedRun.status !== 'draft' || addLineMutation.isPending}
            onClick={() => addLineMutation.mutate()}
          >
            Add line
          </Button>
          <Button
            type="button"
            disabled={!selectedRun || selectedRun.status !== 'draft' || approveMutation.isPending}
            onClick={() => approveMutation.mutate()}
          >
            Approve run
          </Button>
        </FormCard>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Runs</h2>
        {runs.length === 0 ? (
          <EmptyState title="No payroll runs" description="Create a draft run to begin." />
        ) : (
          <DataTable>
            <DataTableHead>
              <tr>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {runs.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    {formatManilaDate(run.period_start)} – {formatManilaDate(run.period_end)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={run.status === 'approved' ? 'success' : 'warning'}>{run.status}</Badge>
                  </td>
                </tr>
              ))}
            </DataTableBody>
          </DataTable>
        )}
      </section>

      {selectedRunId && lines.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Lines for selected run</h2>
          <DataTable>
            <DataTableHead>
              <tr>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3 text-right">Net</th>
              </tr>
            </DataTableHead>
            <DataTableBody>
              {lines.map((line) => (
                <tr key={line.id}>
                  <td className="px-4 py-3">{staffMap.get(line.staff_user_id) ?? line.staff_user_id}</td>
                  <td className="px-4 py-3 text-right">{formatMinorUnits(line.net_minor)}</td>
                </tr>
              ))}
            </DataTableBody>
          </DataTable>
        </section>
      ) : null}
    </div>
  )
}

function FormCard({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">{title}</h2>
      {children}
    </div>
  )
}