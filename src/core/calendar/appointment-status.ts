import type { CalendarEventColor } from '@/core/calendar/types'

/** Editable by staff from calendar (completed uses complete_appointment RPC). */
export const APPOINTMENT_STAFF_STATUSES = ['scheduled', 'booked', 'no_show', 'cancelled'] as const

export type AppointmentStaffStatus = (typeof APPOINTMENT_STAFF_STATUSES)[number]

export const APPOINTMENT_LEGEND = [
  { status: 'scheduled' as const, label: 'Scheduled', color: 'blue' as CalendarEventColor },
  { status: 'booked' as const, label: 'Booked', color: 'green' as CalendarEventColor },
  { status: 'no_show' as const, label: 'No show', color: 'coral' as CalendarEventColor },
] as const

export function appointmentStatusLabel(status: string): string {
  switch (status) {
    case 'scheduled':
      return 'Scheduled'
    case 'booked':
      return 'Booked'
    case 'no_show':
      return 'No show'
    case 'completed':
      return 'Completed'
    case 'cancelled':
      return 'Cancelled'
    default:
      return status.replace(/_/g, ' ')
  }
}

export function appointmentStatusColor(status: string): CalendarEventColor {
  switch (status) {
    case 'booked':
      return 'green'
    case 'no_show':
    case 'cancelled':
      return 'coral'
    case 'completed':
      return 'slate'
    case 'scheduled':
    default:
      return 'blue'
  }
}

export function isAppointmentStaffStatus(s: string): s is AppointmentStaffStatus {
  return (APPOINTMENT_STAFF_STATUSES as readonly string[]).includes(s)
}