import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { fetchSalesBilling, type BillingRef } from '@/core/data/billing'
import { uploadPosPhotos } from '@/core/data/pos-attachments'
import type { SaleRow } from '@/core/data/sales'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { BookingDetailsDialog } from '@/domains/billing/BookingDetailsDialog'
import {
  formatBillingTime,
  money,
  PaymentStatusBadge,
} from '@/domains/billing/PaymentFields'

export function RecentSales({
  branchId,
  sales,
  loading,
  error,
  hotel = false,
}: {
  branchId: string
  sales: SaleRow[]
  loading: boolean
  error?: string | null
  hotel?: boolean
}) {
  const [selected, setSelected] = useState<BillingRef | null>(null)
  const ids = sales.map((s) => s.id)
  const billing = useQuery({
    queryKey: ['billing', 'sales', branchId, ids],
    queryFn: () => fetchSalesBilling(branchId, ids),
    enabled: ids.length > 0,
  })
  const map = new Map((billing.data ?? []).map((r) => [r.id, r]))

  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} />
  if (sales.length === 0) {
    return (
      <EmptyState
        title="No sales yet"
        description={
          hotel
            ? 'Folio posts and walk-in checkouts appear here.'
            : 'Completed sales appear here.'
        }
      />
    )
  }

  return (
    <>
      {billing.error ? (
        <ErrorState
          title="Could not load payment statuses"
          message={billing.error.message}
          onRetry={() => void billing.refetch()}
        />
      ) : null}
      <DataTable>
        <DataTableHead>
          <tr>
            <th className="px-4 py-3">Posted</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3 text-right">Discount</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3">Payment status</th>
            <th className="px-4 py-3 text-right">Balance</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </DataTableHead>
        <DataTableBody>
          {sales.map((sale) => {
            const r = map.get(sale.id)
            return (
              <tr key={sale.id} className="hover:bg-black/[0.02]">
                <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums">
                  {formatBillingTime(sale.posted_at)}
                </td>
                <td className="px-4 py-3 text-sm">{r?.customer_name ?? '—'}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {money(sale.discount_minor)}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums">
                  {money(sale.total_minor)}
                </td>
                <td className="px-4 py-3">
                  {r ? (
                    <PaymentStatusBadge financials={r.financials} />
                  ) : (
                    <span className="text-sm text-[var(--color-text-muted)]">
                      {billing.isLoading ? 'Loading…' : 'Unavailable'}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {r?.financials.charged_to_room ? 'Hotel folio' : money(r?.financials.balance_minor)}
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="secondary"
                    onClick={() => setSelected({ type: 'sale', id: sale.id })}
                  >
                    View sale
                  </Button>
                </td>
              </tr>
            )
          })}
        </DataTableBody>
      </DataTable>
      <BookingDetailsDialog
        target={selected}
        branchId={branchId}
        onClose={() => setSelected(null)}
      />
    </>
  )
}

export type FailedCheckoutPhotos = {
  target: BillingRef
  files: File[]
  errors: string[]
}

export async function attachCheckoutPhotos(
  saleId: string | null | undefined,
  files: File[],
): Promise<FailedCheckoutPhotos | null> {
  if (files.length === 0) return null
  if (!saleId) {
    throw new Error('The sale was saved, but its identifier was not returned for photo upload.')
  }
  const target: BillingRef = { type: 'sale', id: saleId }
  const result = await uploadPosPhotos(target, files)
  return result.failed.length ? { target, files: result.failed, errors: result.errors } : null
}

export function CheckoutPhotoNotice({
  failure,
  onChange,
}: {
  failure: FailedCheckoutPhotos | null
  onChange: (failure: FailedCheckoutPhotos | null) => void
}) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  if (!failure) return null
  return (
    <div role="alert" className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-semibold">Sale saved; some photos did not upload.</p>
      <p>{failure.errors.join(' ')}</p>
      <p>Retrying uploads only the photos and does not create another sale.</p>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              onChange(await attachCheckoutPhotos(failure.target.id, failure.files))
              await queryClient.invalidateQueries({ queryKey: ['pos-attachments'] })
            } catch (e) {
              onChange({
                ...failure,
                errors: [e instanceof Error ? e.message : 'Upload failed'],
              })
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? 'Uploading…' : 'Retry photo upload'}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => onChange(null)}>
          Dismiss
        </Button>
      </div>
    </div>
  )
}
