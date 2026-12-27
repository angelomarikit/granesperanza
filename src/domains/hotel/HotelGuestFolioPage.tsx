import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { fetchBillingDetail } from '@/core/data/billing'
import { Button } from '@/core/ui/Button'
import { BookingDetailsDialog } from '@/domains/billing/BookingDetailsDialog'
import { FinancialSummary } from '@/domains/billing/PaymentFields'
import { Link, useParams } from 'react-router-dom'

import { fetchHotelFolioDetail } from '@/core/data/hotel-allocation'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { formatMinorUnits } from '@/lib/money'

type FolioLine = {
  id: string
  entry_type: string
  amount_minor: number
  description: string
  business_division: string | null
  created_at: string
}

export function HotelGuestFolioPage() {
  const { stayId } = useParams<{ stayId: string }>()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const billing = useQuery({
    queryKey: ['billing', 'folio', stayId],
    queryFn: () => fetchBillingDetail({ type: 'hotel', id: stayId! }),
    enabled: Boolean(stayId),
    staleTime: 0,
  })

  const query = useQuery({
    queryKey: ['hotel-folio', stayId],
    queryFn: () => fetchHotelFolioDetail(stayId!),
    enabled: Boolean(stayId),
  })

  if (!stayId) return <EmptyState title="Missing stay" description="Open a guest account from room allocation." />
  if (query.isLoading) return <LoadingState />
  if (query.data?.error) return <ErrorState message={query.data.error} />

  const payload = query.data?.data as {
    stay: { guest_name: string; booking_ref: string; check_in: string; check_out: string; extra_beds?: number }
    room_number: string
    balance_minor: number
    lines: FolioLine[]
  } | null

  if (!payload) return <EmptyState title="Folio not found" description="This stay may have been removed or you lack access." />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guest folio"
        description={`${payload.stay.guest_name} · Room ${payload.room_number} · ${payload.stay.booking_ref}`}
        actions={
          <Link to="/internal/hotel/allocation" className="text-sm font-medium text-[var(--color-olive)]">
            ← Room allocation
          </Link>
        }
      />
      <p className="text-lg font-semibold">
        Balance {formatMinorUnits(payload.balance_minor)}
      </p>
      {billing.error ? (
        <ErrorState message={billing.error.message} onRetry={() => void billing.refetch()} />
      ) : billing.data ? (
        <section className="space-y-3">
          <FinancialSummary financials={billing.data.financials} />
          <Button onClick={() => setDetailsOpen(true)}>
            {billing.data.can_pay ? 'Record payment and view details' : 'View booking details'}
          </Button>
          {detailsOpen ? (
            <BookingDetailsDialog
              target={{ type: 'hotel', id: stayId }}
              branchId={billing.data.branch_id}
              onClose={() => setDetailsOpen(false)}
            />
          ) : null}
        </section>
      ) : null}
      <p className="text-sm text-[var(--color-text-muted)]">
        Extra beds: {payload.stay.extra_beds ?? 0}
      </p>
      <ul className="divide-y rounded-[10px] border border-[var(--color-border)] bg-white">
        {(payload.lines ?? []).map((line) => (
          <li key={line.id} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{line.description}</p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {line.entry_type}
                {line.business_division ? ` · ${line.business_division}` : ''}
                {' · '}
                {new Date(line.created_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}
              </p>
            </div>
            <span className="font-mono">{formatMinorUnits(line.amount_minor)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}