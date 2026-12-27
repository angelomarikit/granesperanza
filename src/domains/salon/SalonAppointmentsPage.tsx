import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import type { AppointmentStaffStatus } from '@/core/calendar/appointment-status'
import { appointmentsToCalendarEvents } from '@/core/calendar/map-appointment-events'
import { BillingCalendar, BookingListDialog, BookingPaymentCell, useBranchBookingBilling } from '@/domains/billing/BillingCalendar'
import type { BillingRef } from '@/core/data/billing'
import { manilaDateKey } from '@/core/calendar/utils'
import { fetchCatalogItems } from '@/core/data/catalog'
import {
  completeAppointment,
  fetchAppointments,
  scheduleAppointment,
  setAppointmentStatus,
} from '@/core/data/salon'
import { fetchBranchStaff, staffLabel } from '@/core/data/staff'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { currentMonthBounds } from '@/lib/dates'

const DEFAULT_RANGE = currentMonthBounds()
import { parseMajorToMinor } from '@/lib/money'

export function SalonAppointmentsPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const location = useLocation()
  const salonBranchId = branch?.division === 'salon_clinic' ? branch.id : null

  useEffect(() => {
    if (branchLoading || !salonBranchId) return
    if (location.hash !== '#schedule' && location.hash !== '#book-appointment') return
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(location.hash.slice(1))
      if (target) {
        target.scrollIntoView({ block: 'start' })
        target.focus({ preventScroll: true })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [branchLoading, salonBranchId, location.hash, location.key])
  const [range, setRange] = useState(DEFAULT_RANGE)
  const onRangeChange = useCallback((r: { from: string; to: string }) => {
    setRange({ from: r.from, to: r.to })
  }, [])
  const queryClient = useQueryClient()
  const [billingTarget, setBillingTarget] = useState<BillingRef | null>(null)
  const billingQuery = useBranchBookingBilling(branch?.id)
  const { push } = useToast()

  const [serviceId, setServiceId] = useState('')
  const [staffId, setStaffId] = useState('')
  const [startAt, setStartAt] = useState('')
  const [duration, setDuration] = useState('60')
  const [commission, setCommission] = useState('')

  const servicesQuery = useQuery({
    queryKey: ['catalog', branch?.id],
    queryFn: () => fetchCatalogItems(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const staffQuery = useQuery({
    queryKey: ['staff', branch?.id],
    queryFn: () => fetchBranchStaff(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const apptQuery = useQuery({
    queryKey: ['appointments', branch?.id, range.from, range.to],
    queryFn: () => fetchAppointments(branch!.id, range.from, range.to),
    enabled: Boolean(branch?.id),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const services = useMemo(
    () => (servicesQuery.data?.data ?? []).filter((i) => i.item_type === 'service'),
    [servicesQuery.data?.data],
  )

  const staffMap = useMemo(() => {
    const staff = staffQuery.data?.data ?? []
    return new Map<string, string>(
      staff.map((s) => [s.user_id, staffLabel(s)] as const),
    )
  }, [staffQuery.data?.data])

  const serviceMap = useMemo(
    () => new Map(services.map((s) => [s.id, s.name])),
    [services],
  )

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const mins = Number(duration)
      if (!serviceId || !staffId || !startAt || !Number.isFinite(mins)) {
        throw new Error('Fill service, staff, start time, and duration')
      }
      const result = await scheduleAppointment(branch, {
        catalogItemId: serviceId,
        staffUserId: staffId,
        customerId: null,
        startAt: new Date(startAt).toISOString(),
        durationMinutes: mins,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      push('Appointment scheduled', 'success')
      void queryClient.invalidateQueries({ queryKey: ['appointments', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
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
      push('Status updated', 'success')
      void queryClient.invalidateQueries({ queryKey: ['appointments', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const completeMutation = useMutation({
    mutationFn: async (appointmentId: string) => {
      const minor = parseMajorToMinor(commission || '0') ?? 0
      const { error } = await completeAppointment(appointmentId, minor)
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Service completed', 'success')
      void queryClient.invalidateQueries({ queryKey: ['appointments', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const rows = apptQuery.data?.data ?? []

  const calendarEvents = useMemo(
    () => appointmentsToCalendarEvents(rows, serviceMap, staffMap),
    [rows, serviceMap, staffMap],
  )

  const staff = staffQuery.data?.data ?? []

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'salon_clinic') {
    return (
      <EmptyState
        title="Salon workspace required"
        description="Switch to Salon Main or Salon SM to manage appointments."
      />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Appointments"
        description={`View the ${branch.name} schedule and book appointments with a therapist.`}
        actions={
          <nav aria-label="Appointments sections" className="flex flex-wrap gap-2">
            <Link
              to={{ pathname: location.pathname, search: location.search, hash: '#schedule' }}
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-ivory)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
            >
              View schedule
            </Link>
            <Link
              to={{
                pathname: location.pathname,
                search: location.search,
                hash: '#book-appointment',
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
            >
              Book appointment
            </Link>
          </nav>
        }
      />

      <section
        id="schedule"
        aria-labelledby="schedule-heading"
        tabIndex={-1}
        className="scroll-mt-4 space-y-4 focus:outline-none"
      >
        <div className="border-l-4 border-[var(--color-primary)] pl-4">
          <h2
            id="schedule-heading"
            className="text-xl font-semibold tracking-tight text-[var(--color-espresso)] sm:text-2xl"
          >
            Schedule
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Online and staff bookings for {branch.name}. Select an appointment to view details or
            change its status. Online bookings without a therapist are marked Unassigned.
          </p>
        </div>

        {apptQuery.data?.error ? (
          <ErrorState
            title="Could not load appointments"
            message={apptQuery.data.error}
            onRetry={() => void apptQuery.refetch()}
          />
        ) : null}

        <BillingCalendar
          events={calendarEvents}
          loading={apptQuery.isLoading}
          onRangeChange={onRangeChange}
          initialFocusDate={manilaDateKey(new Date())}
          showAppointmentLegend
          appointmentStatusPending={statusMutation.isPending}
          onAppointmentStatusChange={(appointmentId, status) =>
            statusMutation.mutateAsync({ appointmentId, status })
          }
        />
      </section>

      <section
        id="book-appointment"
        aria-labelledby="book-appointment-heading"
        tabIndex={-1}
        className="grid max-w-xl scroll-mt-4 gap-4 rounded-xl border border-[var(--color-border)] bg-white p-6 focus:outline-none"
      >
        <div>
          <h2
            id="book-appointment-heading"
            className="text-xl font-semibold tracking-tight text-[var(--color-espresso)]"
          >
            Book an appointment
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Choose a service, therapist, and start time. Overlapping appointments for the same
            therapist are blocked.
          </p>
        </div>
        <Select
          label="Service"
          name="service"
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          options={[
            { value: '', label: 'Select service…' },
            ...services.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
        <Select
          label="Therapist / staff"
          name="staff"
          value={staffId}
          onChange={(e) => setStaffId(e.target.value)}
          options={[
            { value: '', label: 'Select staff…' },
            ...staff.map((s) => ({ value: s.user_id, label: staffLabel(s) })),
          ]}
        />
        <Input
          label="Start (local)"
          name="startAt"
          type="datetime-local"
          value={startAt}
          onChange={(e) => setStartAt(e.target.value)}
        />
        <Input
          label="Duration (minutes)"
          name="duration"
          type="number"
          min={15}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
        <Input
          label="Commission on complete (PHP, optional)"
          name="commission"
          value={commission}
          onChange={(e) => setCommission(e.target.value)}
        />
        <Button
          type="button"
          disabled={scheduleMutation.isPending}
          onClick={() => scheduleMutation.mutate()}
        >
          Schedule
        </Button>
      </section>

      {apptQuery.isLoading ? (
        <LoadingState />
      ) : apptQuery.data?.error ? null : rows.length === 0 ? (
        <EmptyState
          title="No appointments in this period"
          description="Online bookings appear here automatically. You can also book an appointment using the form above."
        />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3" />
            </tr>
          </DataTableHead>
          <DataTableBody>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-sm">
                  {new Date(row.start_at).toLocaleString('en-PH', {
                    timeZone: 'Asia/Manila',
                  })}
                </td>
                <td className="px-4 py-3">{serviceMap.get(row.catalog_item_id) ?? '—'}</td>
                <td className="px-4 py-3">
                  {row.staff_user_id ? (staffMap.get(row.staff_user_id) ?? 'Staff') : 'Unassigned'}
                </td>
                <td className="px-4 py-3 capitalize">{row.status}</td>
                <td className="px-4 py-3">
                  <BookingPaymentCell
                    record={billingQuery.data?.get(`appointment:${row.id}`)}
                    target={{ type: 'appointment', id: row.id }}
                    onOpen={setBillingTarget}
                  />
                </td>
                <td className="px-4 py-3">
                  {row.status === 'scheduled' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={completeMutation.isPending}
                      onClick={() => completeMutation.mutate(row.id)}
                    >
                      Complete
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
      {billingQuery.error ? (
        <ErrorState
          title="Could not load payment statuses"
          message={billingQuery.error.message}
          onRetry={() => void billingQuery.refetch()}
        />
      ) : null}
      <BookingListDialog
        target={billingTarget}
        branchId={branch.id}
        onClose={() => setBillingTarget(null)}
      />
    </div>
  )
}