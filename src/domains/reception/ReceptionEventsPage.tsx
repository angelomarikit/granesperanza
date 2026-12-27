import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import type { CalendarEvent } from '@/core/calendar/types'
import { BillingCalendar, BookingListDialog, BookingPaymentCell, useBranchBookingBilling } from '@/domains/billing/BillingCalendar'
import type { BillingRef } from '@/core/data/billing'
import { manilaDateKey } from '@/core/calendar/utils'
import {
  confirmEventReservation,
  createEventInquiry,
  fetchEventInquiries,
} from '@/core/data/reception'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'
import { currentMonthBounds, formatManilaDate } from '@/lib/dates'

function inRange(dateKey: string, from: string, to: string) {
  return dateKey >= from && dateKey <= to
}
import { parseMajorToMinor } from '@/lib/money'

export function ReceptionEventsPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const [billingTarget, setBillingTarget] = useState<BillingRef | null>(null)
  const billingQuery = useBranchBookingBilling(branch?.id)
  const { push } = useToast()
  const [contactName, setContactName] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [guestCount, setGuestCount] = useState('50')
  const [requirements, setRequirements] = useState('')
  const [quoteAmount, setQuoteAmount] = useState('')
  const [range, setRange] = useState(currentMonthBounds)
  const onRangeChange = useCallback((r: { from: string; to: string }) => {
    setRange({ from: r.from, to: r.to })
  }, [])

  const listQuery = useQuery({
    queryKey: ['event-inquiries', branch?.id],
    queryFn: () => fetchEventInquiries(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const guests = Number(guestCount)
      if (!contactName || !eventDate || !Number.isFinite(guests)) {
        throw new Error('Contact, date, and guests required')
      }
      const result = await createEventInquiry({
        branchId: branch.id,
        contactName,
        eventDate,
        guestCount: guests,
        requirements,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      push('Inquiry recorded', 'success')
      setContactName('')
      setRequirements('')
      void queryClient.invalidateQueries({ queryKey: ['event-inquiries', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const confirmMutation = useMutation({
    mutationFn: async (inquiryId: string) => {
      const minor = parseMajorToMinor(quoteAmount)
      if (minor == null) throw new Error('Set quote amount (PHP) before confirming')
      const result = await confirmEventReservation(inquiryId, minor, 0)
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      push('Reservation confirmed', 'success')
      void queryClient.invalidateQueries({ queryKey: ['event-inquiries', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const rows = listQuery.data?.data ?? []

  const calendarEvents = useMemo((): CalendarEvent[] => {
    return rows
      .filter((r) => inRange(r.event_date, range.from, range.to))
      .map((r) => ({
        id: r.id,
        kind: 'inquiry' as const,
        status: r.status,
        booking: { type: 'event' as const, id: r.id },
        date: r.event_date,
        title: r.contact_name,
        subtitle: `${r.guest_count} guests · ${r.status.replace(/_/g, ' ')}`,
        color:
          r.status === 'confirmed' ? 'green' : r.status === 'cancelled' ? 'coral' : ('gold' as const),
        description: r.requirements?.trim()
          ? r.requirements
          : `Inquiry status: ${r.status.replace(/_/g, ' ')}`,
      }))
  }, [rows, range.from, range.to])

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'reception_events') {
    return (
      <EmptyState
        title="Reception workspace required"
        description="Switch to Reception Main for event inquiries."
      />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Event inquiries"
        description="Inquiry is not a confirmed booking until you confirm with a quote."
      />

      <BillingCalendar
        events={calendarEvents}
        loading={listQuery.isLoading}
        onRangeChange={onRangeChange}
        initialFocusDate={manilaDateKey(new Date())}
      />

      <section className="max-w-xl space-y-4 rounded-xl border border-[var(--color-border)] bg-white p-6">
        <Input label="Contact name" name="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} />
        <Input label="Event date" name="eventDate" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        <Input label="Guests" name="guestCount" type="number" min={1} value={guestCount} onChange={(e) => setGuestCount(e.target.value)} />
        <Input label="Requirements" name="requirements" value={requirements} onChange={(e) => setRequirements(e.target.value)} />
        <Button type="button" disabled={createMutation.isPending} onClick={() => createMutation.mutate()}>
          Save inquiry
        </Button>
        <Input
          label="Quote amount for confirm (PHP)"
          name="quoteAmount"
          value={quoteAmount}
          onChange={(e) => setQuoteAmount(e.target.value)}
        />
      </section>

      {listQuery.isLoading ? (
        <LoadingState />
      ) : listQuery.data?.error ? (
        <ErrorState message={listQuery.data.error} />
      ) : rows.length === 0 ? (
        <EmptyState title="No inquiries" description="Create an inquiry above." />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Guests</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3" />
            </tr>
          </DataTableHead>
          <DataTableBody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3">{row.contact_name}</td>
                <td className="px-4 py-3">{formatManilaDate(row.event_date)}</td>
                <td className="px-4 py-3">{row.guest_count}</td>
                <td className="px-4 py-3 capitalize">{row.status}</td>
                <td className="px-4 py-3">
                  <BookingPaymentCell
                    record={billingQuery.data?.get(`event:${row.id}`)}
                    target={{ type: 'event', id: row.id }}
                    onOpen={setBillingTarget}
                  />
                </td>
                <td className="px-4 py-3">
                  {row.status === 'inquiry' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={confirmMutation.isPending}
                      onClick={() => confirmMutation.mutate(row.id)}
                    >
                      Confirm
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