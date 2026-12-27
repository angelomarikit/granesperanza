import {
  appointmentStatusColor,
  appointmentStatusLabel,
} from '@/core/calendar/appointment-status'
import type { CalendarEvent } from '@/core/calendar/types'
import { manilaDateKey } from '@/core/calendar/utils'
import type { AppointmentRow } from '@/core/data/salon'

export function appointmentsToCalendarEvents(
  rows: AppointmentRow[],
  serviceMap: Map<string, string>,
  staffMap: Map<string, string>,
): CalendarEvent[] {
  return rows.map((row) => ({
    id: `appt-${row.id}`,
    appointmentId: row.id,
    booking: { type: 'appointment' as const, id: row.id },
    kind: 'appointment' as const,
    date: manilaDateKey(row.start_at),
    title: serviceMap.get(row.catalog_item_id) ?? 'Appointment',
    subtitle: row.staff_user_id
      ? (staffMap.get(row.staff_user_id) ?? 'Staff')
      : 'Unassigned',
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    color: appointmentStatusColor(row.status),
    description: `Status: ${appointmentStatusLabel(row.status)}`,
    statusEditable: row.status !== 'completed' && row.status !== 'cancelled',
  }))
}