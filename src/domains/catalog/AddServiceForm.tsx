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

function bookingHint(division: BusinessDivision) {
  if (division === 'salon_clinic') {
    return 'Shown on the public Book Salon page for this branch when “Online booking” is on.'
  }
  return 'Salon online booking lists services for Salon Main and Salon SM only. Add spa services on those branches for /book/salon.'
}

export function AddServiceForm({ onCreated, compact }: Props) {
  const { branch } = useActiveBranch()
  const { push } = useToast()
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [price, setPrice] = useState('')
  const [duration, setDuration] = useState('60')
  const [bookableOnline, setBookableOnline] = useState(true)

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
        bookableOnline,
      })
      if (result.error) throw new Error(result.error)
      return result.id
    },
    onSuccess: () => {
      push(
        bookableOnline && branch?.division === 'salon_clinic'
          ? 'Service added — available in POS and online booking'
          : 'Service added — available in POS',
        'success',
      )
      setName('')
      setSku('')
      setPrice('')
      setDuration('60')
      onCreated?.()
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (!branch) return null

  return (
    <div
      className={cn(
        compact &&
          'space-y-3 rounded-lg border border-dashed p-4',
        compact && branch.division === 'hotel' && 'hotel-form-inset',
        compact &&
          branch.division !== 'hotel' &&
          'border-[var(--color-border)] bg-[var(--color-ivory)]/50',
        !compact && 'space-y-4',
      )}
    >
      {!compact ? (
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
          Add service
        </h3>
      ) : (
        <p className="text-sm font-medium text-[var(--color-espresso)]">Quick add service</p>
      )}
      <p className="text-xs leading-relaxed text-slate-500">{bookingHint(branch.division)}</p>
      <Input label="Service name" name="serviceName" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Price (PHP)"
          name="servicePrice"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <Input
          label="Duration (minutes)"
          name="serviceDuration"
          type="number"
          min={15}
          step={15}
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>
      <Input
        label="SKU (optional)"
        name="serviceSku"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        hint="Auto-generated if left blank."
      />
      <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="mt-1"
          checked={bookableOnline}
          onChange={(e) => setBookableOnline(e.target.checked)}
        />
        <span>
          <span className="font-medium">Online booking</span>
          <span className="block text-xs text-slate-500">
            Clients can pick this service on the public appointment form.
          </span>
        </span>
      </label>
      <Button
        type="button"
        variant={compact ? 'secondary' : 'primary'}
        className="w-full sm:w-auto"
        disabled={mutation.isPending || !name.trim()}
        onClick={() => mutation.mutate()}
      >
        {mutation.isPending ? 'Saving…' : 'Add service'}
      </Button>
    </div>
  )
}