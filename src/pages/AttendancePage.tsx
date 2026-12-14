import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { fetchAttendance, upsertAttendance } from '@/core/data/attendance'
import { fetchBranchStaff, staffLabel } from '@/core/data/staff'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { currentMonthBounds, formatManilaDate } from '@/lib/dates'

export function AttendancePage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const bounds = currentMonthBounds()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [staffUserId, setStaffUserId] = useState('')
  const [workDate, setWorkDate] = useState(bounds.to)
  const [status, setStatus] = useState<'present' | 'absent' | 'leave' | 'half_day'>(
    'present',
  )

  const staffQuery = useQuery({
    queryKey: ['staff', branch?.id],
    queryFn: () => fetchBranchStaff(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const attendanceQuery = useQuery({
    queryKey: ['attendance', branch?.id, bounds.from, bounds.to],
    queryFn: () => fetchAttendance(branch!.id, bounds.from, bounds.to),
    enabled: Boolean(branch?.id),
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!staffUserId) throw new Error('Select staff')
      const { error } = await upsertAttendance(branch, {
        staffUserId,
        workDate,
        status,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Attendance saved', 'success')
      void queryClient.invalidateQueries({ queryKey: ['attendance', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['calendar', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch) return <EmptyState title="No workspace" description="Select a branch." />

  const staff = staffQuery.data?.data ?? []
  const staffMap = new Map<string, string>(
    staff.map((s) => [s.user_id, staffLabel(s)] as const),
  )
  const rows = attendanceQuery.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Attendance"
        description={`Record staff attendance for ${branch.name} (current month). Requires module.attendance.manage.`}
      />

      <section className="grid max-w-xl gap-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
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
        <Input
          label="Work date"
          name="workDate"
          type="date"
          value={workDate}
          onChange={(e) => setWorkDate(e.target.value)}
        />
        <Select
          label="Status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          options={[
            { value: 'present', label: 'Present' },
            { value: 'absent', label: 'Absent' },
            { value: 'leave', label: 'Leave' },
            { value: 'half_day', label: 'Half day' },
          ]}
        />
        <Button
          type="button"
          disabled={saveMutation.isPending}
          onClick={() => saveMutation.mutate()}
        >
          Save attendance
        </Button>
      </section>

      {attendanceQuery.isLoading ? (
        <LoadingState />
      ) : attendanceQuery.data?.error ? (
        <ErrorState message={attendanceQuery.data.error} />
      ) : rows.length === 0 ? (
        <EmptyState title="No records this month" description="Log attendance above." />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">{formatManilaDate(row.work_date)}</td>
                <td className="px-4 py-3">{staffMap.get(row.staff_user_id) ?? row.staff_user_id}</td>
                <td className="px-4 py-3 capitalize">{row.status.replace('_', ' ')}</td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}