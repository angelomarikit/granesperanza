import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { eventChipSolidClass, eventPillClass } from '@/core/calendar/event-styles'
import type { CalendarEvent, CalendarViewMode } from '@/core/calendar/types'
import {
  addDays,
  dayTitle,
  HOURS,
  manilaDateKey,
  manilaMinutesFromIso,
  manilaTimeLabel,
  monthMatrix,
  monthTitle,
  parseDateKey,
  visibleRange,
  weekDates,
  weekTitle,
} from '@/core/calendar/utils'
import type { AppointmentStaffStatus } from '@/core/calendar/appointment-status'
import { paymentStatusLabels, type BillingRef } from '@/core/data/billing'
import { BookingDetailsDialog } from '@/domains/billing/BookingDetailsDialog'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { CalendarStatusLegend } from '@/core/calendar/CalendarStatusLegend'
import { DayScheduleModal } from '@/core/calendar/DayScheduleModal'
import { Button } from '@/core/ui/Button'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const

type Props = {
  events: CalendarEvent[]
  loading?: boolean
  /** Called when the visible date range changes (for data fetching). */
  onRangeChange?: (range: { from: string; to: string; view: CalendarViewMode }) => void
  initialFocusDate?: string
  className?: string
  showAppointmentLegend?: boolean
  onAppointmentStatusChange?: (
    appointmentId: string,
    status: AppointmentStaffStatus,
  ) => void | Promise<void>
  appointmentStatusPending?: boolean
}

export function GoogleStyleCalendar({
  events,
  loading,
  onRangeChange,
  initialFocusDate,
  className,
  showAppointmentLegend,
  onAppointmentStatusChange,
  appointmentStatusPending,
}: Props) {
  const todayKey = useMemo(() => manilaDateKey(new Date()), [])
  const [view, setView] = useState<CalendarViewMode>('month')
  const [focusDate, setFocusDate] = useState(initialFocusDate ?? todayKey)
  const [scheduleDate, setScheduleDate] = useState<string | null>(null)
  const [scheduleEventId, setScheduleEventId] = useState<string | null>(null)
  const [booking, setBooking] = useState<BillingRef | null>(null)
  const { branch } = useActiveBranch()

  const { y, m } = parseDateKey(focusDate)

  useEffect(() => {
    const range = visibleRange(view, focusDate)
    onRangeChange?.({ ...range, view })
  }, [view, focusDate, onRangeChange])

  const byDate = useMemo(() => indexEventsByDate(events), [events])

  const openSchedule = (dateKey: string, event?: CalendarEvent) => {
    setFocusDate(dateKey)
    if (event?.booking && branch) {
      setScheduleDate(null)
      setScheduleEventId(null)
      setBooking(event.booking)
      return
    }
    setScheduleDate(dateKey)
    setScheduleEventId(event?.id ?? null)
  }

  const closeSchedule = () => {
    setScheduleDate(null)
    setScheduleEventId(null)
  }

  const scheduleEvents = scheduleDate ? (byDate.get(scheduleDate) ?? []) : []

  function goToday() {
    setFocusDate(todayKey)
  }

  function shift(offset: number) {
    if (view === 'month') {
      const nd = new Date(Date.UTC(y, m - 1 + offset, 1))
      setFocusDate(
        `${nd.getUTCFullYear()}-${String(nd.getUTCMonth() + 1).padStart(2, '0')}-01`,
      )
      return
    }
    if (view === 'week') {
      setFocusDate(addDays(focusDate, offset * 7))
      return
    }
    setFocusDate(addDays(focusDate, offset))
  }

  const title =
    view === 'month' ? monthTitle(y, m) : view === 'week' ? weekTitle(focusDate) : dayTitle(focusDate)

  return (
    <div className={cn('space-y-3', className)}>
      {showAppointmentLegend ? <CalendarStatusLegend /> : null}
      <div className="overflow-hidden rounded-[8px] border border-[#dadce0] bg-white shadow-sm">
      <fieldset className="flex flex-col gap-3 border-0 border-b border-[#dadce0] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" className="h-9 px-4 text-sm font-medium" onClick={goToday}>
            Today
          </Button>
          <div className="flex items-center">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
              aria-label="Previous"
              onClick={() => shift(-1)}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
              aria-label="Next"
              onClick={() => shift(1)}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <h2 className="font-sans text-xl font-normal tracking-tight text-[#3c4043] sm:text-[22px]">
            {title}
          </h2>
          {loading ? (
            <span className="text-xs text-[#5f6368]" aria-live="polite">
              Loading…
            </span>
          ) : null}
        </div>
        <div className="flex rounded-[4px] border border-[#dadce0] p-0.5 text-sm">
          {(['month', 'week', 'day'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={cn(
                'rounded-[4px] px-3 py-1.5 capitalize text-[#3c4043]',
                view === mode ? 'bg-[#e8f0fe] font-medium text-[#1967d2]' : 'hover:bg-[#f1f3f4]',
              )}
            >
              {mode}
            </button>
          ))}
        </div>
      </fieldset>

      {view === 'month' ? (
        <MonthView
          year={y}
          month={m}
          todayKey={todayKey}
          focusDate={focusDate}
          byDate={byDate}
          onOpenSchedule={openSchedule}
        />
      ) : null}
      {view === 'week' ? (
        <TimeGridView
          days={weekDates(focusDate)}
          todayKey={todayKey}
          byDate={byDate}
          onOpenSchedule={openSchedule}
        />
      ) : null}
      {view === 'day' ? (
        <TimeGridView
          days={[focusDate]}
          todayKey={todayKey}
          byDate={byDate}
          onOpenSchedule={openSchedule}
        />
      ) : null}

      <p className="border-t border-[#dadce0] px-4 py-2 text-xs text-[#5f6368]">
        Times shown in Asia/Manila · Colored bars are scheduled bookings
      </p>

      <DayScheduleModal
        dateKey={scheduleDate}
        events={scheduleEvents}
        initialEventId={scheduleEventId}
        onClose={closeSchedule}
        onAppointmentStatusChange={onAppointmentStatusChange}
        statusUpdatePending={appointmentStatusPending}
        onOpenBooking={
          branch
            ? (target) => {
                closeSchedule()
                setBooking(target)
              }
            : undefined
        }
      />
      {branch ? (
        <BookingDetailsDialog
          target={booking}
          branchId={branch.id}
          onClose={() => setBooking(null)}
          onAppointmentStatusChange={onAppointmentStatusChange}
        />
      ) : null}
      </div>
    </div>
  )
}

function indexEventsByDate(events: CalendarEvent[]) {
  const map = new Map<string, CalendarEvent[]>()
  for (const ev of events) {
    const list = map.get(ev.date) ?? []
    list.push(ev)
    map.set(ev.date, list)
  }
  for (const [, list] of map) {
    list.sort((a, b) => {
      if (a.startAt && b.startAt) return a.startAt.localeCompare(b.startAt)
      if (a.startAt) return -1
      if (b.startAt) return 1
      return a.title.localeCompare(b.title)
    })
  }
  return map
}

function MonthView({
  year,
  month,
  todayKey,
  focusDate,
  byDate,
  onOpenSchedule,
}: {
  year: number
  month: number
  todayKey: string
  focusDate: string
  byDate: Map<string, CalendarEvent[]>
  onOpenSchedule: (k: string, ev?: CalendarEvent) => void
}) {
  const cells = monthMatrix(year, month)

  return (
    <div className="grid grid-cols-7 border-b border-[#dadce0] text-[11px] font-medium text-[#70757a]">
      {WEEKDAYS.map((d) => (
        <div key={d} className="border-r border-[#dadce0] py-2 text-center last:border-r-0">
          {d}
        </div>
      ))}
      {cells.map((cell, idx) => {
        if (!cell.dateKey) {
          return (
            <div
              key={`empty-${idx}`}
              className="min-h-[6.5rem] border-r border-t border-[#dadce0] bg-[#fafafa] last:border-r-0 sm:min-h-[7rem] md:min-h-[7.5rem]"
            />
          )
        }
        const isToday = cell.dateKey === todayKey
        const isFocus = cell.dateKey === focusDate
        const dayNum = parseDateKey(cell.dateKey).d
        const dayEvents = byDate.get(cell.dateKey) ?? []
        const hasEvents = dayEvents.length > 0
        const visible = dayEvents.slice(0, 3)
        const more = dayEvents.length - visible.length

        return (
          <div
            key={cell.dateKey}
            role="gridcell"
            className={cn(
              'relative flex min-h-[6.5rem] flex-col border-r border-t border-[#dadce0] p-0.5 last:border-r-0 sm:min-h-[7rem] md:min-h-[7.5rem]',
              !cell.inMonth && 'bg-[#fafafa]',
              isFocus && 'bg-[#e8f0fe]/50',
              hasEvents && cell.inMonth && !isFocus && 'bg-[#f8f9fa]/80',
            )}
          >
            <button
              type="button"
              onClick={() => onOpenSchedule(cell.dateKey!)}
              className="mb-0.5 flex w-full items-center gap-1 rounded-[4px] px-1 py-0.5 text-left hover:bg-[#f1f3f4]/80"
              aria-label={`${dayNum}${hasEvents ? `, ${dayEvents.length} scheduled` : ', no events'}`}
            >
              <span
                className={cn(
                  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium',
                  isToday && 'bg-[#1a73e8] text-white',
                  !isToday && 'text-[#3c4043]',
                )}
              >
                {dayNum}
              </span>
              {hasEvents ? (
                <span className="hidden text-[9px] font-semibold uppercase tracking-wide text-[#5f6368] sm:inline">
                  {dayEvents.length} booked
                </span>
              ) : null}
            </button>
            <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden px-0.5 pb-0.5">
              {visible.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className={eventChipSolidClass(ev.color, 'shrink-0 text-left')}
                  title={ev.financials ? `${ev.title} · ${paymentStatusLabels[ev.financials.payment_status]}` : ev.title}
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpenSchedule(cell.dateKey!, ev)
                  }}
                >
                  {!ev.startAt ? (
                    ev.title
                  ) : (
                    <>
                      <span className="mr-1 font-normal opacity-90">
                        {manilaTimeLabel(ev.startAt)}
                      </span>
                      {ev.title}
                    </>
                  )}
                  {ev.financials ? (
                    <span className="block truncate text-[10px] font-normal">
                      {paymentStatusLabels[ev.financials.payment_status]}
                    </span>
                  ) : null}
                </button>
              ))}
              {more > 0 ? (
                <button
                  type="button"
                  className="truncate px-1 py-0.5 text-left text-[10px] font-medium text-[#1967d2] hover:underline"
                  onClick={() => onOpenSchedule(cell.dateKey!)}
                >
                  +{more} more
                </button>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function TimeGridView({
  days,
  todayKey,
  byDate,
  onOpenSchedule,
}: {
  days: string[]
  todayKey: string
  byDate: Map<string, CalendarEvent[]>
  onOpenSchedule: (k: string, ev?: CalendarEvent) => void
}) {
  const hasAllDay = days.some((d) => (byDate.get(d) ?? []).some((e) => !e.startAt))

  return (
    <div className="max-h-[min(70vh,640px)] overflow-auto">
      <div
        className="sticky top-0 z-10 grid border-b border-[#dadce0] bg-white"
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div />
        {days.map((key) => {
          const { d } = parseDateKey(key)
          const label = new Date(key + 'T00:00:00Z').toLocaleDateString('en-PH', {
            timeZone: 'Asia/Manila',
            weekday: 'short',
          })
          const isToday = key === todayKey
          const count = (byDate.get(key) ?? []).length
          return (
            <button
              key={key}
              type="button"
              onClick={() => onOpenSchedule(key)}
              className="border-l border-[#dadce0] py-2 text-center hover:bg-[#f8f9fa]"
            >
              <div className="text-[11px] font-medium uppercase text-[#70757a]">{label}</div>
              <span
                className={cn(
                  'mt-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-lg font-normal',
                  isToday ? 'bg-[#1a73e8] text-white' : 'text-[#3c4043]',
                )}
              >
                {d}
              </span>
              {count > 0 ? (
                <span className="mt-0.5 block text-[9px] font-medium text-[#1967d2]">{count}</span>
              ) : null}
            </button>
          )
        })}
      </div>

      {hasAllDay ? (
        <AllDayRow days={days} byDate={byDate} onOpenSchedule={onOpenSchedule} />
      ) : null}

      <div
        className="grid"
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div className="border-r border-[#dadce0]">
          {HOURS.map((h) => (
            <div
              key={h}
              className="relative h-12 border-b border-[#dadce0] pr-1 text-right text-[10px] leading-[3rem] text-[#70757a]"
            >
              {h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`}
            </div>
          ))}
        </div>
        {days.map((key) => (
          <div
            key={key}
            className="relative cursor-pointer border-r border-[#dadce0] last:border-r-0"
            role="presentation"
            onClick={() => onOpenSchedule(key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onOpenSchedule(key)
            }}
          >
            {HOURS.map((h) => (
              <div key={h} className="h-12 border-b border-[#f1f3f4]" />
            ))}
            <TimedEventsOverlay events={byDate.get(key) ?? []} onOpenSchedule={onOpenSchedule} />
          </div>
        ))}
      </div>
    </div>
  )
}

function AllDayRow({
  days,
  byDate,
  onOpenSchedule,
}: {
  days: string[]
  byDate: Map<string, CalendarEvent[]>
  onOpenSchedule: (k: string, ev?: CalendarEvent) => void
}) {
  return (
    <div
      className="grid border-b border-[#dadce0] bg-[#fafafa]"
      style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
    >
      <div className="flex items-center justify-end border-r border-[#dadce0] pr-1 text-[9px] text-[#70757a]">
        All day
      </div>
      {days.map((key) => {
        const allDay = (byDate.get(key) ?? []).filter((e) => !e.startAt)
        return (
          <div key={key} className="min-h-[1.75rem] space-y-0.5 border-l border-[#dadce0] p-0.5">
            {allDay.map((ev) => (
              <button
                key={ev.id}
                type="button"
                className={eventChipSolidClass(ev.color)}
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenSchedule(key, ev)
                }}
              >
                {ev.title}
                {ev.financials ? (
                  <span className="block truncate text-[10px] font-normal">
                    {paymentStatusLabels[ev.financials.payment_status]}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function TimedEventsOverlay({
  events,
  onOpenSchedule,
}: {
  events: CalendarEvent[]
  onOpenSchedule: (k: string, ev?: CalendarEvent) => void
}) {
  const timed = events.filter((e) => e.startAt)

  return (
    <>
      {timed.map((ev) => {
        const startMin = manilaMinutesFromIso(ev.startAt!)
        const endMin = ev.endAt
          ? manilaMinutesFromIso(ev.endAt)
          : startMin + 60
        const top = ((startMin - 6 * 60) / 60) * 3
        const height = Math.max(((endMin - startMin) / 60) * 3, 1.25)
        if (startMin < 6 * 60 && endMin <= 6 * 60) return null

        return (
          <button
            key={ev.id}
            type="button"
            className={cn(
              eventPillClass(ev.color, 'absolute left-0.5 right-0.5 z-[1] cursor-pointer overflow-hidden border-0'),
              'text-[10px] text-left',
            )}
            style={{ top: `${top}rem`, minHeight: `${height}rem` }}
            title={ev.financials ? `${ev.title} · ${paymentStatusLabels[ev.financials.payment_status]}` : ev.title}
            onClick={(e) => {
              e.stopPropagation()
              onOpenSchedule(ev.date, ev)
            }}
          >
            <span className="block font-semibold">{ev.title}</span>
            <span className="opacity-90">
              {manilaTimeLabel(ev.startAt!)}
              {ev.financials ? ` · ${paymentStatusLabels[ev.financials.payment_status]}` : ''}
            </span>
          </button>
        )
      })}
    </>
  )
}