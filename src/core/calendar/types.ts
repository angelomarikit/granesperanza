import type { BillingRef, Financials } from '@/core/data/billing'

export type CalendarViewMode = 'month' | 'week' | 'day'

export type CalendarEventColor =
  | 'blue'
  | 'green'
  | 'teal'
  | 'olive'
  | 'gold'
  | 'coral'
  | 'slate'

export type CalendarEventKind =
  | 'appointment'
  | 'attendance'
  | 'expense'
  | 'stay'
  | 'inquiry'

export type CalendarEvent = {
  id: string
  title: string
  /** All-day key in Asia/Manila (YYYY-MM-DD). */
  date: string
  /** Optional timed event (UTC instants). */
  startAt?: string
  endAt?: string
  color?: CalendarEventColor
  /** Extra lines shown in the day / event detail modal. */
  description?: string
  subtitle?: string
  kind?: CalendarEventKind
  appointmentId?: string
  status?: string
  statusEditable?: boolean
  booking?: BillingRef
  financials?: Financials
}