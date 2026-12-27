import { ArrowLeft, Clock, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import {
  APPOINTMENT_STAFF_STATUSES,
  appointmentStatusLabel,
  type AppointmentStaffStatus,
} from '@/core/calendar/appointment-status'
import { eventColorDotClass } from '@/core/calendar/event-styles'
import type { BillingRef } from '@/core/data/billing'
import { PaymentStatusBadge } from '@/domains/billing/PaymentFields'
import type { CalendarEvent } from '@/core/calendar/types'
import { dayTitle, manilaTimeLabel } from '@/core/calendar/utils'
import { Button } from '@/core/ui/Button'
import { Select } from '@/core/ui/Select'
import { cn } from '@/lib/utils'

type Props = {
  dateKey: string | null
  events: CalendarEvent[]
  /** When set, opens directly on this event’s detail view. */
  initialEventId?: string | null
  onClose: () => void
  onAppointmentStatusChange?: (
    appointmentId: string,
    status: AppointmentStaffStatus,
  ) => void | Promise<void>
  statusUpdatePending?: boolean
  onOpenBooking?: (target: BillingRef) => void
}

export function DayScheduleModal({
  dateKey,
  events,
  initialEventId,
  onClose,
  onAppointmentStatusChange,
  statusUpdatePending,
  onOpenBooking,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [detailId, setDetailId] = useState<string | null>(dateKey ? initialEventId ?? null : null)
  const [previousSelection, setPreviousSelection] = useState({ dateKey, initialEventId })

  if (previousSelection.dateKey !== dateKey || previousSelection.initialEventId !== initialEventId) {
    setPreviousSelection({ dateKey, initialEventId })
    setDetailId(dateKey ? initialEventId ?? null : null)
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (dateKey && !el.open) el.showModal()
    if (!dateKey && el.open) el.close()
  }, [dateKey])

  const title = dateKey ? dayTitle(dateKey) : ''
  const detailEvent = detailId ? events.find((e) => e.id === detailId) : null

  return (
    <dialog
      ref={ref}
      className="calendar-day-dialog overflow-hidden p-0"
      onClose={(e) => {
        e.stopPropagation()
        onClose()
      }}
      aria-labelledby="day-schedule-title"
    >
      {dateKey ? (
        detailEvent ? (
          <EventDetailPanel
            event={detailEvent}
            dateLabel={title}
            onBack={() => setDetailId(null)}
            onClose={onClose}
            onAppointmentStatusChange={onAppointmentStatusChange}
            statusUpdatePending={statusUpdatePending}
          />
        ) : (
          <DayListPanel
            title={title}
            events={events}
            onClose={onClose}
            onSelectEvent={(id) => {
              const event = events.find((e) => e.id === id)
              if (event?.booking && onOpenBooking) onOpenBooking(event.booking)
              else setDetailId(id)
            }}
          />
        )
      ) : null}
    </dialog>
  )
}

function DayListPanel({
  title,
  events,
  onClose,
  onSelectEvent,
}: {
  title: string
  events: CalendarEvent[]
  onClose: () => void
  onSelectEvent: (id: string) => void
}) {
  return (
    <>
      <div className="border-b border-[#dadce0] bg-[#f8f9fa] px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5f6368]">
              Day schedule
            </p>
            <h2
              id="day-schedule-title"
              className="mt-1 font-sans text-lg font-medium text-[#3c4043] sm:text-xl"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm text-[#5f6368]">
              {events.length === 0
                ? 'Nothing scheduled for this date.'
                : `${events.length} booking${events.length === 1 ? '' : 's'} · tap for details`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5f6368] hover:bg-[#e8eaed]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="max-h-[min(50vh,420px)] overflow-y-auto px-5 py-4">
        {events.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#5f6368]">
            No appointments, stays, or entries on this day. Create one from the form below or POS.
          </p>
        ) : (
          <ul className="space-y-2">
            {events.map((ev) => (
              <li key={ev.id}>
                <button
                  type="button"
                  onClick={() => onSelectEvent(ev.id)}
                  className="flex w-full gap-3 rounded-[8px] border border-[#e8eaed] bg-white p-3 text-left shadow-sm transition hover:border-[#dadce0] hover:bg-[#f8f9fa]"
                >
                  <span className={eventColorDotClass(ev.color, 'mt-1.5')} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#3c4043]">{ev.title}</p>
                    {ev.subtitle ? (
                      <p className="mt-1 text-sm text-[#5f6368]">{ev.subtitle}</p>
                    ) : null}
                    {ev.financials ? (
                      <span className="mt-1 flex flex-wrap items-center gap-1">
                        <PaymentStatusBadge financials={ev.financials} />
                        {ev.status === 'cancelled' ? (
                          <span className="text-xs font-medium text-red-700">Cancelled</span>
                        ) : null}
                      </span>
                    ) : null}
                    {ev.startAt ? (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5f6368]">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        {manilaTimeLabel(ev.startAt)}
                        {ev.endAt ? ` – ${manilaTimeLabel(ev.endAt)}` : null}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-[#5f6368]">All day</p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-[#dadce0] bg-[#f8f9fa] px-5 py-3">
        <Button type="button" variant="secondary" className="w-full" onClick={onClose}>
          Close
        </Button>
      </div>
    </>
  )
}

function EventDetailPanel({
  event,
  dateLabel,
  onBack,
  onClose,
  onAppointmentStatusChange,
  statusUpdatePending,
}: {
  event: CalendarEvent
  dateLabel: string
  onBack: () => void
  onClose: () => void
  onAppointmentStatusChange?: (
    appointmentId: string,
    status: AppointmentStaffStatus,
  ) => void | Promise<void>
  statusUpdatePending?: boolean
  onOpenBooking?: (target: BillingRef) => void
}) {
  const canEditStatus =
    event.kind === 'appointment' &&
    event.appointmentId &&
    event.statusEditable &&
    onAppointmentStatusChange

  return (
    <>
      <div className={cn('border-b border-[#dadce0] px-5 py-4', 'bg-[#f8f9fa]')}>
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={onBack}
            className="rounded-full p-2 text-[#5f6368] hover:bg-[#e8eaed]"
            aria-label="Back to day list"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5f6368]">
              {dateLabel}
            </p>
            <div
              className={cn(
                'mt-3 rounded-[6px] border-l-4 bg-white px-4 py-3 shadow-sm',
                event.color === 'blue' && 'border-l-[#1a73e8]',
                event.color === 'green' && 'border-l-[#33b679]',
                event.color === 'teal' && 'border-l-[#039be5]',
                event.color === 'olive' && 'border-l-[#7cb342]',
                event.color === 'gold' && 'border-l-[#f6bf26]',
                event.color === 'coral' && 'border-l-[#e67c73]',
                event.color === 'slate' && 'border-l-[#616161]',
                !event.color && 'border-l-[#1a73e8]',
              )}
            >
              <h2 className="font-sans text-lg font-medium text-[#3c4043]">{event.title}</h2>
              {event.subtitle ? (
                <p className="mt-1 text-sm text-[#5f6368]">{event.subtitle}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5f6368] hover:bg-[#e8eaed]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="space-y-4 px-5 py-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#70757a]">
            When
          </p>
          {event.startAt ? (
            <p className="mt-1 flex items-center gap-2 text-sm text-[#3c4043]">
              <Clock className="h-4 w-4 text-[#5f6368]" aria-hidden />
              {manilaTimeLabel(event.startAt)}
              {event.endAt ? ` – ${manilaTimeLabel(event.endAt)}` : null}
              <span className="text-[#5f6368]">· Asia/Manila</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-[#3c4043]">All day</p>
          )}
        </div>
        {canEditStatus ? (
          <div>
            <Select
              label="Appointment status"
              name="appointmentStatus"
              value={event.status ?? 'scheduled'}
              disabled={statusUpdatePending}
              onChange={(e) => {
                const next = e.target.value
                if (
                  event.appointmentId &&
                  (APPOINTMENT_STAFF_STATUSES as readonly string[]).includes(next)
                ) {
                  void onAppointmentStatusChange(
                    event.appointmentId,
                    next as AppointmentStaffStatus,
                  )
                }
              }}
              options={[
                ...APPOINTMENT_STAFF_STATUSES.map((s) => ({
                  value: s,
                  label: appointmentStatusLabel(s),
                })),
              ]}
            />
            <p className="mt-2 text-xs text-[#5f6368]">
              Color on the calendar updates immediately (Scheduled, Booked, No show).
            </p>
          </div>
        ) : event.status ? (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#70757a]">
              Status
            </p>
            <p className="mt-1 text-sm text-[#3c4043]">{appointmentStatusLabel(event.status)}</p>
          </div>
        ) : null}
        {event.description ? (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#70757a]">
              Details
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#3c4043]">
              {event.description}
            </p>
          </div>
        ) : null}
      </div>

      <div className="border-t border-[#dadce0] bg-[#f8f9fa] px-5 py-3">
        <Button type="button" variant="secondary" className="w-full" onClick={onBack}>
          Back to day
        </Button>
      </div>
    </>
  )
}