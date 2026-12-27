import { useId, useRef } from 'react'

import {
  paymentMethodOptions,
  paymentStatusLabels,
  type Financials,
  type PaymentKind,
  type PaymentMethod,
} from '@/core/data/billing'
import { Badge } from '@/core/ui/Badge'
import { Input } from '@/core/ui/Input'
import { Select } from '@/core/ui/Select'
import { parsePosAmount } from '@/domains/pos/pos-cart'
import { formatMinorUnits } from '@/lib/money'

export type CheckoutKind = PaymentKind | 'unpaid'
export type CheckoutPayment = { kind: CheckoutKind; amount: string; reference: string }

export const defaultCheckoutPayment: CheckoutPayment = {
  kind: 'full',
  amount: '',
  reference: '',
}

export function money(value: number | null | undefined) {
  return value == null ? '—' : formatMinorUnits(value)
}

export function formatBillingTime(value: string) {
  return new Date(value).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export function statusLabel(status: string) {
  const text = status.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function PaymentStatusBadge({ financials }: { financials: Financials }) {
  const status = financials.payment_status
  const tone =
    status === 'paid'
      ? 'success'
      : status === 'down_payment' || status === 'partial'
        ? 'warning'
        : status === 'unpaid'
          ? 'danger'
          : 'neutral'
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={tone}>{paymentStatusLabels[status]}</Badge>
      {financials.charged_to_room ? <Badge>Charged to room</Badge> : null}
    </span>
  )
}

export function FinancialSummary({ financials: f }: { financials: Financials }) {
  return (
    <div className="space-y-2">
      <PaymentStatusBadge financials={f} />
      <dl className="grid grid-cols-1 gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-[var(--color-text-muted)]">Total</dt>
          <dd className="font-semibold tabular-nums">{money(f.total_minor)}</dd>
        </div>
        <div>
          <dt className="text-[var(--color-text-muted)]">
            {f.charged_to_room ? 'Settlement' : 'Net paid'}
          </dt>
          <dd className="font-semibold tabular-nums">
            {f.charged_to_room ? 'Hotel folio' : money(f.net_paid_minor)}
          </dd>
        </div>
        <div>
          <dt className="text-[var(--color-text-muted)]">
            {f.charged_to_room ? 'Room charge amount' : 'Balance due'}
          </dt>
          <dd className="font-semibold tabular-nums">
            {f.charged_to_room ? money(f.total_minor) : money(f.balance_minor)}
          </dd>
        </div>
      </dl>
      {f.refunded_minor > 0 ? (
        <p className="text-sm">
          Received {money(f.received_minor)} · Refunded {money(f.refunded_minor)}
        </p>
      ) : null}
      {f.credit_minor > 0 ? (
        <p className="text-sm font-medium text-amber-900">
          Retained credit: {money(f.credit_minor)}
        </p>
      ) : null}
      {f.price_estimated ? (
        <p className="text-sm text-amber-900">
          This earlier booking uses the current price as an estimate. Confirm the total before
          recording a payment.
        </p>
      ) : null}
    </div>
  )
}

export function resolvePayment(
  value: CheckoutPayment,
  balance: number | null,
): {
  amount: number
  kind: PaymentKind
  error: string | null
} {
  if (balance === null) {
    return { amount: 0, kind: 'full', error: 'Confirm the total before continuing.' }
  }
  if (value.kind === 'unpaid') return { amount: 0, kind: 'partial', error: null }
  if (value.kind === 'full') return { amount: balance, kind: 'full', error: null }
  const amount = parsePosAmount(value.amount)
  if (amount === null || amount <= 0) {
    return {
      amount: 0,
      kind: value.kind,
      error: 'Enter a payment greater than zero with up to 2 decimal places.',
    }
  }
  if (amount >= balance) {
    return {
      amount,
      kind: value.kind,
      error:
        amount > balance
          ? 'Payment exceeds the remaining balance.'
          : 'Choose full payment to pay the entire remaining balance.',
    }
  }
  return { amount, kind: value.kind, error: null }
}

export function PaymentFields({
  value,
  onChange,
  balance,
  allowDownPayment = true,
  allowUnpaid = false,
  unpaidLabel = 'Leave unpaid',
  disabled = false,
  showReference = true,
}: {
  value: CheckoutPayment
  onChange: (value: CheckoutPayment) => void
  balance: number | null
  allowDownPayment?: boolean
  allowUnpaid?: boolean
  unpaidLabel?: string
  disabled?: boolean
  showReference?: boolean
}) {
  const id = useId()
  const options = [
    { value: 'full', label: 'Pay full balance' },
    ...(allowDownPayment ? [{ value: 'down_payment', label: 'Down payment' }] : []),
    { value: 'partial', label: 'Partial payment' },
    ...(allowUnpaid ? [{ value: 'unpaid', label: unpaidLabel }] : []),
  ]
  const resolved = resolvePayment(value, balance)
  return (
    <div className="space-y-3">
      <Select
        id={`${id}-kind`}
        label="Payment option"
        value={value.kind}
        disabled={disabled}
        onChange={(e) =>
          onChange({ ...value, kind: e.target.value as CheckoutKind, amount: '' })
        }
        options={options}
      />
      {value.kind === 'down_payment' || value.kind === 'partial' ? (
        <Input
          id={`${id}-amount`}
          label="Amount received (PHP)"
          inputMode="decimal"
          value={value.amount}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, amount: e.target.value })}
          placeholder="0.00"
          error={value.amount && resolved.error ? resolved.error : undefined}
        />
      ) : null}
      {showReference && value.kind !== 'unpaid' ? (
        <Input
          id={`${id}-reference`}
          label="Payment reference (optional)"
          maxLength={300}
          value={value.reference}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, reference: e.target.value })}
        />
      ) : null}
      {balance !== null && !resolved.error ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          Receiving now <strong className="text-[var(--color-text)]">{money(resolved.amount)}</strong>
          {' · '}Balance after payment{' '}
          <strong className="text-[var(--color-text)]">
            {money(Math.max(0, balance - resolved.amount))}
          </strong>
        </p>
      ) : null}
    </div>
  )
}

export function MethodSelect({
  value,
  onChange,
  disabled,
}: {
  value: PaymentMethod
  onChange: (method: PaymentMethod) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <Select
      id={id}
      label="Payment method"
      value={value}
      disabled={disabled}
      options={paymentMethodOptions}
      onChange={(e) => onChange(e.target.value as PaymentMethod)}
    />
  )
}

/** Reuse a key when retrying the same submitted request. */
export function useRequestKey() {
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null)
  return {
    get(payload: unknown) {
      const fingerprint = JSON.stringify(payload)
      if (!attempt.current || attempt.current.fingerprint !== fingerprint) {
        attempt.current = { fingerprint, key: crypto.randomUUID() }
      }
      return attempt.current.key
    },
    reset() {
      attempt.current = null
    },
  }
}
