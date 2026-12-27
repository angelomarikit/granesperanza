import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import {
  fetchBranchBookings,
  isBillingType,
  paymentStatusLabels,
  type BillingRecord,
  type BillingRef,
} from '@/core/data/billing'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Pagination } from '@/core/ui/Pagination'
import { Select } from '@/core/ui/Select'
import {
  BookingDetailsDialog,
  type BillingAction,
} from '@/domains/billing/BookingDetailsDialog'
import {
  formatBillingTime,
  money,
  PaymentStatusBadge,
  statusLabel,
} from '@/domains/billing/PaymentFields'

export function PosBookingsPanel({ branchId }: { branchId: string }) {
  const id = useId()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [date, setDate] = useState('')
  const [includeCancelled, setIncludeCancelled] = useState(false)
  const [paymentFilter, setPaymentFilter] = useState('')
  const filterKey = JSON.stringify([search, date, includeCancelled, paymentFilter, branchId])
  const [pagination, setPagination] = useState({ key: filterKey, page: 1 })
  const page = pagination.key === filterKey ? pagination.page : 1
  const setPage = (next: number) => setPagination({ key: filterKey, page: next })
  const [selected, setSelected] = useState<{
    target: BillingRef
    action: BillingAction
  } | null>(null)

  const linkedType = searchParams.get('bookingType')
  const linkedId = searchParams.get('bookingId')
  const linked =
    isBillingType(linkedType) && linkedId ? { type: linkedType, id: linkedId } : null

  const query = useQuery({
    queryKey: ['billing', 'pos', branchId, search, date, includeCancelled],
    queryFn: async () => {
      const items: BillingRecord[] = []
      let offset = 0
      for (;;) {
        const result = await fetchBranchBookings(branchId, {
          from: date || null,
          to: date || null,
          includeCancelled,
          search,
          limit: 500,
          offset,
        })
        items.push(...result.items)
        offset += result.items.length
        if (offset >= result.total || result.items.length === 0) break
      }
      return items
    },
  })

  const filtered = (query.data ?? []).filter(
    (r) => !paymentFilter || r.financials.payment_status === paymentFilter,
  )
  const pageSize = 10
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pages)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function close() {
    setSelected(null)
    if (linkedType || linkedId) {
      const next = new URLSearchParams(searchParams)
      next.delete('bookingType')
      next.delete('bookingId')
      setSearchParams(next, { replace: true })
    }
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="space-y-4 rounded-[var(--ops-radius,10px)] border border-[var(--hotel-border,var(--ops-border,var(--color-border)))] bg-[var(--hotel-surface,var(--ops-surface,white))] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-heading`} className="text-base font-semibold">
          Scheduled bookings
        </h2>
        <Button
          variant="secondary"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          Refresh bookings
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          id={`${id}-search`}
          label="Search bookings"
          value={search}
          placeholder="Customer, service, or booking reference"
          onChange={(e) => setSearch(e.target.value)}
        />
        <Input
          id={`${id}-date`}
          label="Booking date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Select
          id={`${id}-payment`}
          label="Payment status"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          options={[
            { value: '', label: 'All payment statuses' },
            ...Object.entries(paymentStatusLabels).map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={includeCancelled}
            onChange={(e) => setIncludeCancelled(e.target.checked)}
          />
          Show cancelled bookings
        </label>
        {date ? (
          <button type="button" className="text-sm underline" onClick={() => setDate('')}>
            Clear date
          </button>
        ) : null}
      </div>

      {query.isLoading ? (
        <LoadingState message="Loading bookings…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : visible.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          {search || date || paymentFilter
            ? 'No bookings match these filters.'
            : 'No bookings for this branch yet.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {visible.map((r) => (
            <li
              key={`${r.type}-${r.id}`}
              className="flex flex-col gap-3 rounded-lg border border-[var(--color-border)] bg-white p-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <p className="break-words font-medium">
                  {r.customer_name} · {r.title}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-text-muted)]">
                  <span>
                    {r.type === 'hotel'
                      ? `${r.date} to ${r.check_out}`
                      : r.start_at
                        ? `${formatBillingTime(r.start_at)} (Manila)`
                        : r.date}
                  </span>
                  <Badge tone={r.status === 'cancelled' ? 'danger' : 'neutral'}>
                    {statusLabel(r.status)}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <PaymentStatusBadge financials={r.financials} />
                  <span>
                    Total {money(r.financials.total_minor)} · Paid{' '}
                    {money(r.financials.net_paid_minor)} · Balance{' '}
                    {money(r.financials.balance_minor)}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  aria-label={`View booking for ${r.customer_name}`}
                  onClick={() =>
                    setSelected({ target: { type: r.type, id: r.id }, action: 'details' })
                  }
                >
                  View details
                </Button>
                {r.can_pay ? (
                  <Button
                    aria-label={`Record payment for ${r.customer_name}`}
                    onClick={() =>
                      setSelected({ target: { type: r.type, id: r.id }, action: 'payment' })
                    }
                  >
                    {r.type === 'hotel' && r.financials.received_minor === 0
                      ? 'Down payment'
                      : 'Record payment'}
                  </Button>
                ) : null}
                {r.status !== 'cancelled' &&
                ['scheduled', 'booked', 'inquiry', 'quoted', 'reserved', 'confirmed'].includes(
                  r.status,
                ) ? (
                  <Button
                    variant="secondary"
                    className="!text-red-700"
                    aria-label={`Delete booking for ${r.customer_name}`}
                    onClick={() =>
                      setSelected({ target: { type: r.type, id: r.id }, action: 'cancel' })
                    }
                  >
                    Delete booking
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      {filtered.length > pageSize ? (
        <Pagination
          page={currentPage}
          pageSize={pageSize}
          total={filtered.length}
          onPageChange={setPage}
        />
      ) : null}
      <BookingDetailsDialog
        target={selected?.target ?? linked}
        initialAction={selected?.action ?? 'details'}
        branchId={branchId}
        onClose={close}
      />
    </section>
  )
}
