import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import type { AppointmentStaffStatus } from '@/core/calendar/appointment-status'
import { appointmentsToCalendarEvents } from '@/core/calendar/map-appointment-events'
import { GoogleStyleCalendar } from '@/core/calendar/GoogleStyleCalendar'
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
  const [range, setRange] = useState(DEFAULT_RANGE)
  const onRangeChange = useCallback((r: { from: string; to: string }) => {
    setRange({ from: r.from, to: r.to })
  }, [])
  const queryClient = useQueryClient()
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
        description="Therapist schedules with overlap protection at the database level."
      />

      <GoogleStyleCalendar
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

      <section className="grid max-w-xl gap-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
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
      ) : apptQuery.data?.error ? (
        <ErrorState message={apptQuery.data.error} />
      ) : rows.length === 0 ? (
        <EmptyState title="No appointments this month" description="Schedule one above." />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3">Status</th>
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
                <td className="px-4 py-3">{staffMap.get(row.staff_user_id) ?? '—'}</td>
                <td className="px-4 py-3 capitalize">{row.status}</td>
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
    </div>
  )
}