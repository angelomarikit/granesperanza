import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'

import {
  billingRpc,
  type BillingRef,
  type BillingType,
  type Financials,
} from '@/core/data/billing'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Dialog } from '@/core/ui/Dialog'
import { Input } from '@/core/ui/Input'
import { ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Pagination } from '@/core/ui/Pagination'
import { BookingDetailsDialog } from '@/domains/billing/BookingDetailsDialog'
import {
  formatBillingTime,
  money,
  PaymentStatusBadge,
  statusLabel,
} from '@/domains/billing/PaymentFields'

type CustomerSpending = {
  customer: {
    id: string
    full_name: string
    email: string | null
    phone: string | null
    created_at: string
    branch_name: string
  }
  summary: {
    received_minor: number
    refunded_minor: number
    net_paid_minor: number
    charges_minor: number
    outstanding_minor: number
    count: number
  }
  items: {
    type: BillingType
    id: string
    title: string
    date: string
    status: string
    financials: Financials
  }[]
}

export function CustomerDetailsDialog({
  customerId,
  branchId,
  onClose,
}: {
  customerId: string
  branchId: string
  onClose: () => void
}) {
  const id = useId()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<BillingRef | null>(null)
  const pageSize = 10
  const invalidRange = Boolean(from && to && from > to)

  const query = useQuery({
    queryKey: ['customer-spending', branchId, customerId, from, to, page],
    queryFn: async () =>
      (await billingRpc('get_customer_spending', {
        p_customer_id: customerId,
        p_from: from || null,
        p_to: to || null,
        p_limit: pageSize,
        p_offset: (page - 1) * pageSize,
      })) as CustomerSpending,
    enabled: !invalidRange,
    staleTime: 0,
  })

  // Show one modal at a time; returning preserves the customer's date filter and page.
  if (selected) {
    return (
      <BookingDetailsDialog
        target={selected}
        branchId={branchId}
        onClose={() => setSelected(null)}
      />
    )
  }

  const data = query.data
  return (
    <Dialog
      open
      wide
      title={data?.customer.full_name ?? 'Customer details'}
      description={data ? `Customer at ${data.customer.branch_name}` : undefined}
      onClose={onClose}
      closeLabel="Close"
    >
      {data ? (
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-[var(--color-text-muted)]">Email</dt>
            <dd className="break-words">{data.customer.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Phone</dt>
            <dd className="break-words">{data.customer.phone || '—'}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-muted)]">Customer since</dt>
            <dd>{formatBillingTime(data.customer.created_at)} (Manila)</dd>
          </div>
        </dl>
      ) : null}

      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Input
          id={`${id}-from`}
          label="From date"
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value)
            setPage(1)
          }}
        />
        <Input
          id={`${id}-to`}
          label="To date"
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value)
            setPage(1)
          }}
        />
        <Button
          variant="secondary"
          disabled={!from && !to}
          onClick={() => {
            setFrom('')
            setTo('')
            setPage(1)
          }}
        >
          All dates
        </Button>
      </div>

      {invalidRange ? (
        <p role="alert" className="text-sm text-red-700">
          The start date must be on or before the end date.
        </p>
      ) : query.isLoading ? (
        <LoadingState message="Loading customer spending…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : data ? (
        <>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Net spending', data.summary.net_paid_minor],
              ['Total charges', data.summary.charges_minor],
              ['Outstanding balance', data.summary.outstanding_minor],
              ['Refunded', data.summary.refunded_minor],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-[var(--color-border)] bg-slate-50 p-3">
                <dt className="text-xs font-medium text-[var(--color-text-muted)]">{label}</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{money(Number(value))}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-[var(--color-text-muted)]">
            Net spending is money received less refunds. Dates refer to the booking or sale date.
            Room charges are included in the linked hotel stay.
          </p>

          <h3 className="text-sm font-semibold">Bookings and sales</h3>
          {data.items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--color-border)] p-4 text-sm text-[var(--color-text-muted)]">
              {from || to
                ? 'No bookings or sales in this date range.'
                : 'This customer has no bookings or sales yet.'}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
              {data.items.map((item) => (
                <li key={`${item.type}:${item.id}`} className="space-y-2 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{item.date}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={item.status === 'cancelled' ? 'danger' : 'neutral'}>
                        {statusLabel(item.status)}
                      </Badge>
                      <PaymentStatusBadge financials={item.financials} />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm tabular-nums">
                      Total {money(item.financials.total_minor)}
                      {item.financials.charged_to_room
                        ? ' · Settled through hotel folio'
                        : ` · Paid ${money(item.financials.net_paid_minor)} · Balance ${money(item.financials.balance_minor)}`}
                    </p>
                    <Button
                      variant="secondary"
                      onClick={() => setSelected({ type: item.type, id: item.id })}
                    >
                      View details
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {data.summary.count > pageSize ? (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={data.summary.count}
              onPageChange={setPage}
            />
          ) : null}
        </>
      ) : null}
    </Dialog>
  )
}
