import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import type { CalendarEvent } from '@/core/calendar/types'
import { appointmentsToCalendarEvents } from '@/core/calendar/map-appointment-events'
import { BillingCalendar } from '@/domains/billing/BillingCalendar'
import { manilaDateKey } from '@/core/calendar/utils'
import { fetchAttendance } from '@/core/data/attendance'
import { HotelBookingRequests } from '@/domains/hotel/components/HotelBookingRequests'
import { fetchCatalogItems } from '@/core/data/catalog'
import { fetchExpenses } from '@/core/data/expenses'
import { fetchAppointments, setAppointmentStatus } from '@/core/data/salon'
import { fetchBranchStaff, staffLabel } from '@/core/data/staff'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'
import { currentMonthBounds } from '@/lib/dates'
import { formatMinorUnits } from '@/lib/money'
import type { AppointmentStaffStatus } from '@/core/calendar/appointment-status'

export function CalendarPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const [range, setRange] = useState(currentMonthBounds)
  const queryClient = useQueryClient()
  const { push } = useToast()

  const onRangeChange = useCallback((r: { from: string; to: string }) => {
    setRange({ from: r.from, to: r.to })
  }, [])

  const staffQuery = useQuery({
    queryKey: ['staff', branch?.id],
    queryFn: () => fetchBranchStaff(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const catalogQuery = useQuery({
    queryKey: ['catalog', branch?.id, 'calendar'],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id && branch?.division === 'salon_clinic'),
  })

  const attendanceQuery = useQuery({
    queryKey: ['calendar', branch?.id, range.from, range.to, 'attendance'],
    queryFn: () => fetchAttendance(branch!.id, range.from, range.to),
    enabled: Boolean(branch?.id),
  })

  const expensesQuery = useQuery({
    queryKey: ['calendar', branch?.id, range.from, range.to, 'expenses'],
    queryFn: () => fetchExpenses(branch!.id, range.from, range.to),
    enabled: Boolean(branch?.id),
  })

  const appointmentsQuery = useQuery({
    queryKey: ['appointments', branch?.id, range.from, range.to],
    queryFn: () => fetchAppointments(branch!.id, range.from, range.to),
    enabled: Boolean(branch?.id && branch?.division === 'salon_clinic'),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const statusMutation = useMutation({
    mutationFn: async ({
      appointmentId,
      status,
    }: {
      appointmentId: string
      status: AppointmentStaffStatus
    }) => {
      const { error } = await setAppointmentStatus(appointmentId, status)
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Appointment status updated', 'success')
      void queryClient.invalidateQueries({ queryKey: ['appointments', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['billing'] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const events = useMemo((): CalendarEvent[] => {
    const out: CalendarEvent[] = []
    const staffMap = new Map<string, string>(
      (staffQuery.data?.data ?? []).map((s) => [s.user_id, staffLabel(s)]),
    )
    const services = (catalogQuery.data?.data ?? []).filter((i) => i.item_type === 'service')
    const serviceMap = new Map<string, string>(services.map((s) => [s.id, s.name]))

    if (branch?.division === 'salon_clinic') {
      out.push(
        ...appointmentsToCalendarEvents(
          appointmentsQuery.data?.data ?? [],
          serviceMap,
          staffMap,
        ),
      )
    }

    for (const row of attendanceQuery.data?.data ?? []) {
      out.push({
        id: `att-${row.id}`,
        kind: 'attendance',
        date: row.work_date,
        title: `Attendance: ${staffMap.get(row.staff_user_id) ?? 'Staff'}`,
        subtitle: row.status,
        color: row.status === 'present' ? 'green' : 'coral',
        description: `Work date ${row.work_date} · ${row.status}`,
      })
    }

    for (const row of expensesQuery.data?.data ?? []) {
      out.push({
        id: `exp-${row.id}`,
        kind: 'expense',
        date: row.expense_date,
        title: `${row.category} ${formatMinorUnits(row.amount_minor)}`,
        subtitle: 'Operating expense',
        color: 'gold',
        description: row.description?.trim() || row.category,
      })
    }

    return out
  }, [
    appointmentsQuery.data?.data,
    attendanceQuery.data?.data,
    branch?.division,
    catalogQuery.data?.data,
    expensesQuery.data?.data,
    staffQuery.data?.data,
  ])

  if (branchLoading) return <LoadingState />
  if (!branch) return <EmptyState title="No workspace" description="Select a branch." />

  const loading =
    attendanceQuery.isLoading ||
    expensesQuery.isLoading ||
    (branch.division === 'salon_clinic' && appointmentsQuery.isLoading)
  const error =
    appointmentsQuery.data?.error ??
    attendanceQuery.data?.error ??
    expensesQuery.data?.error

  const showSalon = branch.division === 'salon_clinic'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description={
          showSalon
            ? `Branch schedule for ${branch.name} — appointments, attendance, and expenses.`
            : branch.division === 'hotel'
              ? `Branch schedule for ${branch.name} — hotel stays, attendance, and expenses.`
              : `Branch schedule for ${branch.name} — events, attendance, and expenses.`
        }
      />

      {error ? <ErrorState message={error} /> : null}

      {branch.division === 'hotel' ? <HotelBookingRequests branchId={branch.id} /> : null}

      <BillingCalendar
        includeOtherDivisions
        events={events}
        loading={loading}
        onRangeChange={onRangeChange}
        initialFocusDate={manilaDateKey(new Date())}
        showAppointmentLegend={showSalon}
        appointmentStatusPending={statusMutation.isPending}
        onAppointmentStatusChange={
          showSalon
            ? (appointmentId, status) =>
                statusMutation.mutateAsync({ appointmentId, status })
            : undefined
        }
      />
    </div>
  )
}