import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { createBranchService } from '@/core/data/catalog'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { useToast } from '@/core/ui/Toast'
import { parseMajorToMinor } from '@/lib/money'
import type { BusinessDivision } from '@/types/domain'
import { cn } from '@/lib/utils'

type Props = {
  onCreated?: () => void
  compact?: boolean
}

type DivisionFormCopy = {
  title: string
  hint: string
  showOnlineBooking: boolean
  onlineBookingHint: string
  durationLabel: string
  durationHint?: string
  defaultDuration: string
  defaultBookableOnline: boolean
  successMessage: (bookableOnline: boolean) => string
}

const DIVISION_FORM: Record<BusinessDivision, DivisionFormCopy> = {
  salon_clinic: {
    title: 'Quick add service',
    hint: 'Salon & clinic services appear in POS and on the public Book Salon page when online booking is enabled.',
    showOnlineBooking: true,
    onlineBookingHint: 'Clients can choose this service on /book/salon for this branch.',
    durationLabel: 'Duration (minutes)',
    defaultDuration: '60',
    defaultBookableOnline: true,
    successMessage: (online) =>
      online ? 'Service added — POS and online booking' : 'Service added — POS only',
  },
  reception_events: {
    title: 'Quick add package or add-on',
    hint: 'Event packages and add-ons for Reception POS. Public event inquiries use the reception booking flow, not this checkbox.',
    showOnlineBooking: false,
    onlineBookingHint: '',
    durationLabel: 'Duration (minutes)',
    defaultDuration: '60',
    defaultBookableOnline: false,
    successMessage: () => 'Item added — available in Reception POS',
  },
  hotel: {
    title: 'Quick add service',
    hint: 'Adds a service to this branch catalog (stored in the database). Sell at POS or post to a checked-in guest folio. For retail products with stock, use Catalog.',
    durationHint: 'For untimed items, 15 minutes is fine.',
    showOnlineBooking: false,
    onlineBookingHint: '',
    durationLabel: 'Service time (minutes)',
    defaultDuration: '15',
    defaultBookableOnline: false,
    successMessage: () => 'Item added — available in Hotel POS',
  },
}

export function AddServiceForm({ onCreated, compact }: Props) {
  const { branch } = useActiveBranch()
  const { push } = useToast()
  const copy = branch ? DIVISION_FORM[branch.division] : DIVISION_FORM.salon_clinic

  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [price, setPrice] = useState('')
  const [duration, setDuration] = useState(copy.defaultDuration)
  const [bookableOnline, setBookableOnline] = useState(copy.defaultBookableOnline)

  const [previousBranch, setPreviousBranch] = useState(branch)
  if (previousBranch !== branch) {
    setPreviousBranch(branch)
    if (branch) {
      const next = DIVISION_FORM[branch.division]
      setDuration(next.defaultDuration)
      setBookableOnline(next.defaultBookableOnline)
    }
  }

  const mutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const unitPriceMinor = parseMajorToMinor(price)
      if (unitPriceMinor == null) throw new Error('Enter a valid price')
      const mins = Number(duration)
      if (!Number.isFinite(mins) || mins <= 0) throw new Error('Enter duration in minutes')
      const result = await createBranchService(branch.id, {
        name,
        sku: sku.trim() || undefined,
        unitPriceMinor,
        durationMinutes: mins,
        bookableOnline: copy.showOnlineBooking ? bookableOnline : false,
      })
      if (result.error) throw new Error(result.error)
      return result.id
    },
    onSuccess: () => {
      push(copy.successMessage(bookableOnline), 'success')
      setName('')
      setSku('')
      setPrice('')
      setDuration(copy.defaultDuration)
      setBookableOnline(copy.defaultBookableOnline)
      onCreated?.()
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (!branch) return null

  return (
    <div
      className={cn(
        compact && 'space-y-3 rounded-lg border border-dashed p-4',
        compact && branch.division === 'hotel' && 'hotel-form-inset',
        compact &&
          branch.division !== 'hotel' &&
          'border-[var(--color-border)] bg-[var(--color-ivory)]/50',
        !compact && 'space-y-4',
      )}
    >
      {!compact ? (
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Add catalog item
        </h3>
      ) : (
        <p className="text-sm font-medium text-[var(--color-espresso)]">{copy.title}</p>
      )}
      <p className="text-xs leading-relaxed text-slate-500">{copy.hint}</p>
      <Input label="Name" name="serviceName" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Price (PHP)"
          name="servicePrice"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <Input
          label={copy.durationLabel}
          name="serviceDuration"
          type="number"
          min={15}
          step={15}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          hint={copy.durationHint}
        />
      </div>
      <Input
        label="SKU (optional)"
        name="serviceSku"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        hint="Auto-generated if left blank."
      />
      {copy.showOnlineBooking ? (
        <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-1"
            checked={bookableOnline}
            onChange={(e) => setBookableOnline(e.target.checked)}
          />
          <span>
            <span className="font-medium">Online booking</span>
            <span className="block text-xs text-slate-500">{copy.onlineBookingHint}</span>
          </span>
        </label>
      ) : null}
      <Button
        type="button"
        variant={compact ? 'secondary' : 'primary'}
        className="w-full sm:w-auto"
        disabled={mutation.isPending || !name.trim()}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? 'Saving…' : 'Add to catalog'}
      </Button>
    </div>
  )
}