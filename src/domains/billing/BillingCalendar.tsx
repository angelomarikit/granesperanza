import { useQuery } from '@tanstack/react-query'
import { useCallback, useId, useMemo, useState, type ComponentProps } from 'react'

import { GoogleStyleCalendar } from '@/core/calendar/GoogleStyleCalendar'
import type { CalendarEvent, CalendarViewMode } from '@/core/calendar/types'
import { eachDateKeyUntil, manilaDateKey, visibleRange } from '@/core/calendar/utils'
import {
  fetchBranchBookings,
  fetchCalendarBookings,
  paymentStatusLabels,
  type BillingRecord,
  type BillingRef,
} from '@/core/data/billing'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { Select } from '@/core/ui/Select'
import { BookingDetailsDialog } from '@/domains/billing/BookingDetailsDialog'
import { money, PaymentStatusBadge } from '@/domains/billing/PaymentFields'

type Props = ComponentProps<typeof GoogleStyleCalendar> & {
  includeOtherDivisions?: boolean
}

export function BillingCalendar({
  events,
  onRangeChange,
  includeOtherDivisions = false,
  ...props
}: Props) {
  const { branch } = useActiveBranch()
  const id = useId()
  const [range, setRange] = useState(() =>
    visibleRange('month', props.initialFocusDate ?? manilaDateKey(new Date())),
  )
  const [filter, setFilter] = useState('')

  const changeRange = useCallback(
    (r: { from: string; to: string; view: CalendarViewMode }) => {
      setRange((prev) => (prev.from === r.from && prev.to === r.to ? prev : { from: r.from, to: r.to }))
      onRangeChange?.(r)
    },
    [onRangeChange],
  )

  const query = useQuery({
    queryKey: ['billing', 'calendar', branch?.id, range.from, range.to],
    queryFn: () => fetchCalendarBookings(branch!.id, range.from, range.to),
    enabled: Boolean(branch?.id),
    staleTime: 0,
    refetchOnMount: 'always',
  })

  const enriched = useMemo(() => {
    const records = query.data ?? []
    const map = new Map(records.map((r) => [`${r.type}:${r.id}`, r]))
    const out: CalendarEvent[] = events.map((event) => {
      if (!event.booking) return event
      const record = map.get(`${event.booking.type}:${event.booking.id}`)
      if (!record) return event
      return {
        ...event,
        financials: record.financials,
        status: record.status,
        color: record.status === 'cancelled' ? 'coral' : event.color,
        statusEditable:
          event.statusEditable && record.status !== 'cancelled' && record.status !== 'completed',
        subtitle:
          event.kind === 'appointment' && record.customer_id
            ? `${record.customer_name} · ${event.subtitle ?? ''}`.replace(/ · $/, '')
            : event.subtitle,
      }
    })

    if (includeOtherDivisions && branch?.division !== 'salon_clinic') {
      for (const record of records) {
        if (record.type === 'hotel' && record.check_out) {
          for (const night of eachDateKeyUntil(record.date, record.check_out)) {
            if (night < range.from || night > range.to) continue
            out.push({
              id: `hotel-${record.id}-${night}`,
              kind: 'stay',
              booking: { type: 'hotel', id: record.id },
              date: night,
              title: record.customer_name,
              subtitle: `${record.title} · ${record.status.replace(/_/g, ' ')}`,
              color:
                record.status === 'checked_in'
                  ? 'teal'
                  : record.status === 'cancelled'
                    ? 'coral'
                    : 'blue',
              description: `Check-in ${record.date} · Check-out ${record.check_out}`,
              status: record.status,
              financials: record.financials,
            })
          }
        } else if (record.type === 'event') {
          out.push({
            id: `event-${record.id}`,
            kind: 'inquiry',
            booking: { type: 'event', id: record.id },
            date: record.date,
            title: record.customer_name,
            subtitle: record.title,
            color: record.status === 'cancelled' ? 'coral' : 'gold',
            status: record.status,
            financials: record.financials,
          })
        }
      }
    }

    return filter
      ? out.filter((event) => event.booking && event.financials?.payment_status === filter)
      : out
  }, [events, query.data, includeOtherDivisions, branch?.division, range, filter])

  return (
    <div className="space-y-3">
      <div className="max-w-xs">
        <Select
          id={`${id}-filter`}
          label="Filter by payment status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          options={[
            { value: '', label: 'All payment statuses' },
            ...Object.entries(paymentStatusLabels).map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>
      {query.error ? (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">
          <p>Could not load booking payments: {query.error.message}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      ) : null}
      <GoogleStyleCalendar
        key={branch?.id ?? 'none'}
        {...props}
        events={enriched}
        loading={props.loading || query.isLoading}
        onRangeChange={changeRange}
      />
    </div>
  )
}

export function useBranchBookingBilling(branchId: string | undefined) {
  return useQuery({
    queryKey: ['billing', 'branch-list', branchId],
    queryFn: async () => {
      const items: BillingRecord[] = []
      let offset = 0
      for (;;) {
        const page = await fetchBranchBookings(branchId!, {
          includeCancelled: true,
          limit: 500,
          offset,
        })
        items.push(...page.items)
        offset += page.items.length
        if (offset >= page.total || page.items.length === 0) break
      }
      return new Map(items.map((r) => [`${r.type}:${r.id}`, r]))
    },
    enabled: Boolean(branchId),
    staleTime: 0,
  })
}

export function BookingPaymentCell({
  record,
  onOpen,
  target,
}: {
  record?: BillingRecord
  onOpen: (target: BillingRef) => void
  target: BillingRef
}) {
  return (
    <div className="space-y-1.5">
      {record ? (
        <>
          <PaymentStatusBadge financials={record.financials} />
          <p className="whitespace-nowrap text-xs text-[var(--color-text-muted)]">
            Balance {money(record.financials.balance_minor)}
          </p>
        </>
      ) : (
        <p className="text-xs text-[var(--color-text-muted)]">Payment status unavailable</p>
      )}
      <Button variant="secondary" onClick={() => onOpen(target)}>
        Details & payments
      </Button>
    </div>
  )
}

export function BookingListDialog({
  target,
  branchId,
  onClose,
}: {
  target: BillingRef | null
  branchId: string
  onClose: () => void
}) {
  return <BookingDetailsDialog target={target} branchId={branchId} onClose={onClose} />
}
