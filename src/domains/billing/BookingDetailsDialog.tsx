import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  APPOINTMENT_STAFF_STATUSES,
  appointmentStatusLabel,
  type AppointmentStaffStatus,
} from '@/core/calendar/appointment-status'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import {
  billingRpc,
  cancelBooking,
  fetchBillingDetail,
  finalizeBooking,
  invalidateBilling,
  recordPayment,
  type BillingRecord,
  type BillingRef,
  type PaymentMethod,
} from '@/core/data/billing'
import { fetchCatalogItems } from '@/core/data/catalog'
import { fetchCustomers, filterCustomers } from '@/core/data/customers'
import { uploadPosPhotos } from '@/core/data/pos-attachments'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Dialog } from '@/core/ui/Dialog'
import { Input } from '@/core/ui/Input'
import { ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { PosCartLineEditor } from '@/domains/pos/PosCartLineEditor'
import {
  addPosCartItem,
  minorToInput,
  parsePosAmount,
  posCartSummary,
  posCheckoutLines,
  type PosCartLine,
} from '@/domains/pos/pos-cart'
import { PhotoPicker, SavedPhotos, useBranchCapability } from '@/domains/billing/PosPhotos'
import {
  defaultCheckoutPayment,
  FinancialSummary,
  formatBillingTime,
  MethodSelect,
  money,
  PaymentFields,
  resolvePayment,
  statusLabel,
  useRequestKey,
  type CheckoutPayment,
} from '@/domains/billing/PaymentFields'

export type BillingAction = 'details' | 'payment' | 'cancel'
type AppointmentStatusChange = (
  appointmentId: string,
  status: AppointmentStaffStatus,
) => void | Promise<void>

export function BookingDetailsDialog({
  target,
  branchId,
  onClose,
  initialAction = 'details',
  onAppointmentStatusChange,
}: {
  target: BillingRef | null
  branchId: string
  onClose: () => void
  initialAction?: BillingAction
  onAppointmentStatusChange?: AppointmentStatusChange
}) {
  if (!target) return null
  return (
    <DetailsLoader
      key={`${branchId}:${target.type}:${target.id}`}
      target={target}
      branchId={branchId}
      onClose={onClose}
      initialAction={initialAction}
      onAppointmentStatusChange={onAppointmentStatusChange}
    />
  )
}

function DetailsLoader({
  target,
  branchId,
  onClose,
  initialAction,
  onAppointmentStatusChange,
}: {
  target: BillingRef
  branchId: string
  onClose: () => void
  initialAction: BillingAction
  onAppointmentStatusChange?: AppointmentStatusChange
}) {
  const [busy, setBusy] = useState(false)
  const query = useQuery({
    queryKey: ['billing', 'detail', branchId, target.type, target.id],
    queryFn: () => fetchBillingDetail(target),
    staleTime: 0,
  })
  const record = query.data
  const linked =
    record?.type === 'sale' &&
    record.linked_id &&
    (record.linked_type === 'appointment' || record.linked_type === 'event')
      ? { type: record.linked_type, id: record.linked_id }
      : null

  if (linked && record?.branch_id === branchId) {
    return (
      <DetailsLoader
        target={linked}
        branchId={branchId}
        onClose={onClose}
        initialAction={initialAction}
      />
    )
  }

  const wrongBranch = record && record.branch_id !== branchId
  return (
    <Dialog
      open
      wide
      title={target.type === 'sale' ? 'Sale details' : 'Booking details'}
      onClose={() => {
        if (!busy) onClose()
      }}
      closeLabel="Close"
      busy={busy}
    >
      {query.isLoading ? (
        <LoadingState message="Loading details…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : wrongBranch ? (
        <ErrorState message="This record belongs to another branch. Switch to that branch to view it." />
      ) : record ? (
        <Details
          record={record}
          initialAction={initialAction}
          onAppointmentStatusChange={onAppointmentStatusChange}
          onBusyChange={setBusy}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  )
}

type Mode = 'details' | 'payment' | 'finalize' | 'cancel' | 'refund' | 'customer'

function Details({
  record: r,
  onAppointmentStatusChange,
  initialAction,
  onBusyChange,
  onClose,
}: {
  record: BillingRecord
  onAppointmentStatusChange?: AppointmentStatusChange
  initialAction: BillingAction
  onBusyChange: (busy: boolean) => void
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>(initialAction)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [photoRetry, setPhotoRetry] = useState<{ files: File[]; errors: string[] } | null>(null)
  const pos = useBranchCapability(r.branch_id, 'module.pos.use')
  const target: BillingRef = { type: r.type, id: r.id }
  const f = r.financials

  function setWorking(value: boolean) {
    setBusy(value)
    onBusyChange(value)
  }

  async function finished(text: string, photos: File[] = []) {
    setMessage(text)
    if (photos.length) {
      const result = await uploadPosPhotos(target, photos)
      setPhotoRetry(result.failed.length ? { files: result.failed, errors: result.errors } : null)
    }
    await invalidateBilling(queryClient)
    setMode('details')
  }

  async function retryPhotos() {
    if (!photoRetry || busy) return
    setWorking(true)
    try {
      const result = await uploadPosPhotos(target, photoRetry.files)
      setPhotoRetry(result.failed.length ? { files: result.failed, errors: result.errors } : null)
      await queryClient.invalidateQueries({ queryKey: ['pos-attachments'] })
    } finally {
      setWorking(false)
    }
  }

  function start(next: Mode) {
    setMessage(null)
    setMode(next)
  }

  const posUrl = `/internal/pos?bookingType=${r.type}&bookingId=${r.id}`

  return (
    <div className="min-w-0 space-y-4 text-[var(--color-text)]">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-base font-semibold">{r.title}</h3>
          <Badge tone={r.status === 'cancelled' ? 'danger' : 'neutral'}>
            {statusLabel(r.status)}
          </Badge>
        </div>
        <p className="text-sm">
          {r.type === 'hotel'
            ? `${r.date} to ${r.check_out}`
            : r.start_at
              ? `${formatBillingTime(r.start_at)} (Manila)`
              : r.date}
          {r.booking_ref ? ` · ${r.booking_ref}` : ''}
          {r.extra_beds ? ` · ${r.extra_beds} extra bed(s)` : ''}
        </p>
        <p className="break-words text-sm font-medium">{r.customer_name}</p>
        {r.email || r.phone ? (
          <p className="break-words text-sm text-[var(--color-text-muted)]">
            {[r.email, r.phone].filter(Boolean).join(' · ')}
          </p>
        ) : null}
      </div>

      {r.type !== 'sale' ? (
        <section className="rounded-lg border border-[var(--color-border)] p-3">
          <h3 className="text-sm font-semibold">Customer note</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">
            {r.customer_note || 'No customer note.'}
          </p>
          {r.other_note ? (
            <>
              <h3 className="mt-3 text-sm font-semibold">
                {r.type === 'event'
                  ? 'Event requirements'
                  : r.type === 'hotel'
                    ? 'Special requests'
                    : 'Appointment notes'}
              </h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.other_note}</p>
            </>
          ) : null}
        </section>
      ) : null}

      {r.cancellation ? (
        <p className="whitespace-pre-wrap break-words rounded-lg bg-red-50 p-3 text-sm text-red-900">
          Cancelled {formatBillingTime(r.cancellation.cancelled_at)} (Manila). Reason:{' '}
          {r.cancellation.reason}
        </p>
      ) : null}

      <FinancialSummary financials={f} />

      {message ? (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          {message}
        </p>
      ) : null}
      {photoRetry ? (
        <div role="alert" className="space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          <p>
            The transaction was saved, but some photos did not upload. Retry the photos below;
            this will not record another payment.
          </p>
          <p>{photoRetry.errors.join(' ')}</p>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => void retryPhotos()}>
              {busy ? 'Uploading…' : 'Retry photo upload'}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setPhotoRetry(null)}>
              Discard failed photos
            </Button>
          </div>
        </div>
      ) : null}

      {mode === 'details' ? (
        <>
          {r.type === 'appointment' &&
          onAppointmentStatusChange &&
          r.status !== 'completed' &&
          r.status !== 'cancelled' ? (
            <AppointmentStatusControl
              record={r}
              onChange={onAppointmentStatusChange}
              onCancel={() => start('cancel')}
            />
          ) : null}
          <div className="flex flex-wrap gap-2">
            {r.can_pay ? (
              <Button onClick={() => start('payment')}>
                {r.type === 'hotel' && f.received_minor === 0
                  ? 'Record down payment or payment'
                  : 'Record payment'}
              </Button>
            ) : null}
            {r.can_finalize ? (
              <Button variant="secondary" onClick={() => start('finalize')}>
                Post booking as sale
              </Button>
            ) : null}
            {r.can_link_customer ? (
              <Button variant="secondary" onClick={() => start('customer')}>
                Link customer
              </Button>
            ) : null}
            {r.can_refund ? (
              <Button variant="secondary" onClick={() => start('refund')}>
                Record refund
              </Button>
            ) : null}
            {r.can_cancel ? (
              <Button variant="danger" onClick={() => start('cancel')}>
                Delete booking
              </Button>
            ) : null}
          </div>
          {!r.can_cancel && r.cancel_block && r.type !== 'sale' && r.status !== 'cancelled' ? (
            <p className="text-xs text-[var(--color-text-muted)]">{r.cancel_block}.</p>
          ) : null}
          {r.type === 'event' && f.total_minor === null ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              Confirm this event with a quote on the Reception & Events page before recording
              payments.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            {pos.data && location.pathname !== '/internal/pos' ? (
              <Link className="underline" to={posUrl} onClick={onClose}>
                Open in POS
              </Link>
            ) : null}
            {r.type === 'hotel' && r.folio_id ? (
              <Link
                className="underline"
                to={`/internal/hotel/folio/${r.id}`}
                onClick={onClose}
              >
                Open guest folio
              </Link>
            ) : null}
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Payment history</h3>
            {r.financials.charged_to_room ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                This sale is settled through the guest's hotel folio.
              </p>
            ) : r.history?.length ? (
              <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
                {r.history.map((h) => (
                  <li
                    key={`${h.entry_type}-${h.id}`}
                    className="flex flex-wrap justify-between gap-2 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {h.description}
                        {h.method ? ` · ${statusLabel(h.method)}` : ''}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {formatBillingTime(h.created_at)} (Manila)
                      </p>
                      {h.reference ? (
                        <p className="break-words text-xs">Reference: {h.reference}</p>
                      ) : null}
                    </div>
                    <span className="font-medium tabular-nums">
                      {h.entry_type === 'refund' ? '−' : ''}
                      {money(h.amount_minor)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)]">No payments recorded.</p>
            )}
          </section>
          <SavedPhotos target={target} branchId={r.branch_id} />
        </>
      ) : null}

      {mode === 'payment' || mode === 'finalize' ? (
        <PaymentForm
          record={r}
          finalize={mode === 'finalize'}
          busy={busy}
          setBusy={setWorking}
          onBack={() => setMode('details')}
          onFinished={finished}
        />
      ) : null}
      {mode === 'cancel' ? (
        <CancelForm
          record={r}
          busy={busy}
          setBusy={setWorking}
          onBack={() => setMode('details')}
          onFinished={finished}
        />
      ) : null}
      {mode === 'refund' ? (
        <RefundForm
          record={r}
          busy={busy}
          setBusy={setWorking}
          onBack={() => setMode('details')}
          onFinished={finished}
        />
      ) : null}
      {mode === 'customer' ? (
        <LinkCustomerForm
          record={r}
          busy={busy}
          setBusy={setWorking}
          onBack={() => setMode('details')}
          onFinished={finished}
        />
      ) : null}
    </div>
  )
}

type FormProps = {
  record: BillingRecord
  busy: boolean
  setBusy: (busy: boolean) => void
  onBack: () => void
  onFinished: (message: string, photos?: File[]) => Promise<void>
}

function useAction({ setBusy, onFinished }: FormProps) {
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)
  async function run(action: () => Promise<void>, message: string, photos: File[] = []) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError(null)
    try {
      await action()
      await onFinished(message, photos)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The action could not be completed.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  return { error, setError, run }
}

function FormFooter({
  busy,
  onBack,
  label,
  error,
  disabled = false,
  danger = false,
}: {
  busy: boolean
  onBack: () => void
  label: string
  error: string | null
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" disabled={busy} onClick={onBack}>
          Back to details
        </Button>
        <Button type="submit" variant={danger ? 'danger' : 'primary'} disabled={busy || disabled}>
          {busy ? 'Saving…' : label}
        </Button>
      </div>
    </div>
  )
}

function PaymentForm(props: FormProps & { finalize: boolean }) {
  const { record: r, finalize, busy, onBack } = props
  const id = useId()
  const [snapshot] = useState(r)
  const [payment, setPayment] = useState<CheckoutPayment>(() =>
    !finalize &&
    r.type === 'hotel' &&
    r.status === 'confirmed' &&
    r.financials.received_minor === 0
      ? { kind: 'down_payment', amount: '', reference: '' }
      : defaultCheckoutPayment,
  )
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [photos, setPhotos] = useState<File[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [cart, setCart] = useState<PosCartLine[]>([])
  const [selectedItem, setSelectedItem] = useState('')
  const initialized = useRef(false)
  const requestKey = useRequestKey()
  const action = useAction(props)

  const catalog = useQuery({
    queryKey: ['catalog', r.branch_id],
    queryFn: () => fetchCatalogItems(r.branch_id),
    enabled: finalize,
  })

  useEffect(() => {
    if (!finalize || initialized.current || !catalog.data?.data) return
    initialized.current = true
    const items = catalog.data.data
    if (snapshot.type === 'appointment') {
      const item = items.find((i) => i.id === snapshot.catalog_item_id)
      if (item) {
        const line = addPosCartItem([], item)[0]!
        const price = snapshot.financials.total_minor ?? item.unit_price_minor
        setCart([{ ...line, unitPriceMinor: price, manualPriceInput: minorToInput(price) }])
      }
    }
  }, [catalog.data, finalize, snapshot])

  const summary = posCartSummary(cart)
  const previous = snapshot.financials.net_paid_minor
  const balance = finalize
    ? summary.valid && cart.length > 0
      ? Math.max(0, summary.total - previous)
      : null
    : snapshot.financials.balance_minor
  const resolved = resolvePayment(payment, balance)
  const excess = finalize && summary.valid && cart.length > 0 && summary.total < previous
  const allowed =
    finalize ? r.can_finalize : r.can_pay

  return (
    <form
      className="space-y-4 border-t border-[var(--color-border)] pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!allowed) {
          action.setError('This record can no longer accept this action.')
          return
        }
        if (excess) {
          action.setError('The sale total cannot be less than payments already received.')
          return
        }
        if (resolved.error) {
          action.setError(resolved.error)
          return
        }
        if (snapshot.financials.price_estimated && !confirmed) {
          action.setError('Confirm the estimated total before continuing.')
          return
        }
        if (!finalize && resolved.amount <= 0) {
          action.setError('Enter a payment greater than zero.')
          return
        }
        void action.run(
          async () => {
            const lines = finalize ? posCheckoutLines(cart) : null
            const input = {
              amountMinor: resolved.amount,
              method,
              kind: resolved.kind,
              reference: payment.reference,
            }
            const idempotencyKey = requestKey.get({
              ...input,
              lines,
              total: snapshot.financials.total_minor,
            })
            if (finalize) {
              await finalizeBooking(r, { ...input, idempotencyKey }, lines)
            } else {
              await recordPayment(snapshot, { ...input, idempotencyKey })
            }
          },
          finalize ? 'Booking posted as a sale.' : 'Payment recorded.',
          photos,
        )
      }}
    >
      <h3 className="text-base font-semibold">
        {finalize ? 'Post booking as sale' : 'Record payment'}
      </h3>
      {finalize ? (
        <div className="space-y-3">
          <p className="text-sm text-[var(--color-text-muted)]">
            Posting creates one sale and deducts any tracked inventory. Payments already received
            are applied to this sale.
          </p>
          {catalog.isLoading ? (
            <p className="text-sm">Loading catalog…</p>
          ) : catalog.error || catalog.data?.error ? (
            <p role="alert" className="text-sm text-red-700">
              {catalog.error?.message ?? catalog.data?.error}
            </p>
          ) : (
            <>
              {cart.length > 0 ? (
                <PosCartLineEditor cart={cart} onChange={setCart} disabled={busy} />
              ) : (
                <p className="text-sm">Add the items for this sale.</p>
              )}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <Select
                    id={`${id}-item`}
                    label="Add catalog item"
                    value={selectedItem}
                    disabled={busy}
                    onChange={(e) => setSelectedItem(e.target.value)}
                    options={[
                      { value: '', label: 'Select an item…' },
                      ...(catalog.data?.data ?? []).map((item) => ({
                        value: item.id,
                        label: `${item.name} · ${money(item.unit_price_minor)}`,
                      })),
                    ]}
                  />
                </div>
                <Button
                  variant="secondary"
                  disabled={busy || !selectedItem}
                  onClick={() => {
                    const item = catalog.data?.data?.find((i) => i.id === selectedItem)
                    if (!item) return
                    setCart((prev) => {
                      const next = addPosCartItem(prev, item)
                      if (prev.length === 0 && r.type === 'event' && r.financials.total_minor != null) {
                        const price = r.financials.total_minor
                        return [
                          {
                            ...next[0]!,
                            unitPriceMinor: price,
                            manualPriceInput: minorToInput(price),
                          },
                        ]
                      }
                      return next
                    })
                    setSelectedItem('')
                  }}
                >
                  Add item
                </Button>
              </div>
              <p className="text-sm">
                Sale total <strong>{summary.valid ? money(summary.total) : '—'}</strong>
                {' · '}Previously paid <strong>{money(previous)}</strong>
                {' · '}Remaining <strong>{money(balance)}</strong>
              </p>
              {excess ? (
                <p role="alert" className="text-sm text-red-700">
                  The sale total is less than payments already received.
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {snapshot.financials.price_estimated ? (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={confirmed}
            disabled={busy}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          I confirm the estimated total of {money(snapshot.financials.total_minor)}.
        </label>
      ) : null}

      <PaymentFields
        value={payment}
        onChange={setPayment}
        balance={balance}
        allowDownPayment={snapshot.financials.received_minor === 0}
        allowUnpaid={finalize}
        unpaidLabel={previous > 0 ? 'No additional payment now' : 'Leave unpaid'}
        disabled={busy}
      />
      {payment.kind !== 'unpaid' && balance !== 0 ? (
        <MethodSelect value={method} onChange={setMethod} disabled={busy} />
      ) : null}
      <PhotoPicker files={photos} onChange={setPhotos} disabled={busy} />
      <FormFooter
        busy={busy}
        onBack={onBack}
        label={finalize ? 'Confirm and post sale' : 'Save payment'}
        error={action.error}
        disabled={!allowed || (finalize && (cart.length === 0 || !summary.valid || excess))}
      />
    </form>
  )
}

function CancelForm(props: FormProps) {
  const { record: r, busy, onBack } = props
  const id = useId()
  const [reason, setReason] = useState('')
  const action = useAction(props)
  return (
    <form
      className="space-y-4 border-t border-[var(--color-border)] pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!reason.trim()) {
          action.setError('Enter a reason for cancelling this booking.')
          return
        }
        void action.run(() => cancelBooking(r, reason.trim()), 'Booking cancelled.')
      }}
    >
      <h3 className="text-base font-semibold">Delete this booking?</h3>
      <p className="text-sm">
        This cancels the booking for <strong>{r.customer_name}</strong> and releases its scheduled
        time or room. The booking and its payment history remain available as cancelled.
      </p>
      {r.financials.net_paid_minor > 0 ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          {money(r.financials.net_paid_minor)} has been received. It will remain as retained
          credit. A manager can record a separate refund after cancellation.
        </p>
      ) : null}
      {!r.can_cancel ? (
        <p role="alert" className="text-sm text-red-700">
          {r.cancel_block ?? 'This booking cannot be cancelled.'}
        </p>
      ) : null}
      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">
          Cancellation reason
        </label>
        <textarea
          id={id}
          required
          maxLength={500}
          rows={3}
          value={reason}
          disabled={busy}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm"
        />
      </div>
      <FormFooter
        busy={busy}
        onBack={onBack}
        label="Confirm cancellation"
        error={action.error}
        disabled={!r.can_cancel}
        danger
      />
    </form>
  )
}

function RefundForm(props: FormProps) {
  const { record: r, busy, onBack } = props
  const id = useId()
  const [amount, setAmount] = useState(minorToInput(r.financials.credit_minor))
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [reason, setReason] = useState('')
  const key = useRequestKey()
  const action = useAction(props)
  return (
    <form
      className="space-y-4 border-t border-[var(--color-border)] pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        const parsed = parsePosAmount(amount)
        if (parsed === null || parsed <= 0 || parsed > r.financials.credit_minor) {
          action.setError('Enter a refund greater than zero and no more than the retained credit.')
          return
        }
        if (!reason.trim()) {
          action.setError('Enter a refund reason.')
          return
        }
        const payload = {
          p_type: r.type,
          p_id: r.id,
          p_amount_minor: parsed,
          p_method: method,
          p_reason: reason.trim(),
        }
        void action.run(async () => {
          await billingRpc('refund_cancelled_booking', {
            ...payload,
            p_idempotency_key: key.get(payload),
          })
        }, 'Refund recorded.')
      }}
    >
      <h3 className="text-base font-semibold">Record refund</h3>
      <p className="text-sm text-[var(--color-text-muted)]">
        Record money returned to the customer. This does not send an electronic transfer.
      </p>
      <Input
        id={`${id}-amount`}
        label="Refund amount (PHP)"
        inputMode="decimal"
        value={amount}
        disabled={busy}
        onChange={(e) => setAmount(e.target.value)}
      />
      <MethodSelect value={method} onChange={setMethod} disabled={busy} />
      <Input
        id={`${id}-reason`}
        label="Refund reason"
        required
        maxLength={300}
        value={reason}
        disabled={busy}
        onChange={(e) => setReason(e.target.value)}
      />
      <FormFooter busy={busy} onBack={onBack} label="Save refund" error={action.error} />
    </form>
  )
}

function LinkCustomerForm(props: FormProps) {
  const { record: r, busy, onBack } = props
  const id = useId()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  const action = useAction(props)
  const customers = useQuery({
    queryKey: ['customers', r.branch_id],
    queryFn: () => fetchCustomers(r.branch_id),
  })
  const filtered = filterCustomers(customers.data?.data ?? [], search)
  const selectedCustomer = (customers.data?.data ?? []).find((c) => c.id === selected)
  const options =
    selectedCustomer && !filtered.some((c) => c.id === selected)
      ? [selectedCustomer, ...filtered]
      : filtered

  return (
    <form
      className="space-y-4 border-t border-[var(--color-border)] pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!selected) {
          action.setError('Select a customer or create a new customer.')
          return
        }
        void action.run(async () => {
          await billingRpc('link_booking_customer', {
            p_type: r.type,
            p_id: r.id,
            p_customer_id: selected,
            p_create: false,
          })
        }, 'Customer linked.')
      }}
    >
      <h3 className="text-base font-semibold">Link customer</h3>
      <p className="text-sm text-[var(--color-text-muted)]">
        Linking includes this booking and its payments in the customer's spending history.
      </p>
      {customers.isLoading ? <p className="text-sm">Loading customers…</p> : null}
      {customers.error || customers.data?.error ? (
        <p role="alert" className="text-sm text-red-700">
          {customers.error?.message ?? customers.data?.error}
        </p>
      ) : null}
      <Input
        id={`${id}-search`}
        label="Search customers"
        value={search}
        disabled={busy}
        onChange={(e) => setSearch(e.target.value)}
      />
      <Select
        id={`${id}-customer`}
        label="Existing customer"
        value={selected}
        disabled={busy}
        onChange={(e) => setSelected(e.target.value)}
        options={[
          { value: '', label: 'Select a customer…' },
          ...options.map((c) => ({
            value: c.id,
            label: [c.full_name, c.email, c.phone].filter(Boolean).join(' · '),
          })),
        ]}
      />
      <Button
        variant="secondary"
        disabled={busy}
        onClick={() =>
          void action.run(async () => {
            await billingRpc('link_booking_customer', {
              p_type: r.type,
              p_id: r.id,
              p_customer_id: null,
              p_create: true,
            })
          }, 'Customer created and linked.')
        }
      >
        Create customer from {r.customer_name}
      </Button>
      <FormFooter
        busy={busy}
        onBack={onBack}
        label="Link selected customer"
        error={action.error}
        disabled={!selected}
      />
    </form>
  )
}

function AppointmentStatusControl({
  record,
  onChange,
  onCancel,
}: {
  record: BillingRecord
  onChange: AppointmentStatusChange
  onCancel: () => void
}) {
  const id = useId()
  const queryClient = useQueryClient()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="space-y-2">
      <Select
        id={id}
        label="Appointment status"
        value={record.status}
        disabled={pending}
        options={APPOINTMENT_STAFF_STATUSES.map((status) => ({
          value: status,
          label: appointmentStatusLabel(status),
        }))}
        onChange={async (e) => {
          const next = e.target.value as AppointmentStaffStatus
          if (next === 'cancelled') {
            onCancel()
            return
          }
          setPending(true)
          setError(null)
          try {
            await onChange(record.id, next)
            await invalidateBilling(queryClient)
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not update appointment status.')
          } finally {
            setPending(false)
          }
        }}
      />
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </div>
  )
}
