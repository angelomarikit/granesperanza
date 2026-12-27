import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { CustomerNoteField } from '@/public/booking/forms/CustomerNoteField'
import { submitReceptionInquiry } from '@/public/data/publicBooking'

export function ReceptionBookingForm({
  onSuccess,
}: {
  onSuccess?: () => void
}) {
  const [done, setDone] = useState(false)
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerNote, setCustomerNote] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [guestCount, setGuestCount] = useState('80')
  const [requirements, setRequirements] = useState('')

  const mutation = useMutation({
    mutationFn: async () => {
      const guests = Number(guestCount)
      if (!contactName.trim() || !email.trim() || !eventDate || !Number.isFinite(guests)) {
        throw new Error('Please complete required fields.')
      }
      const result = await submitReceptionInquiry({
        contactName,
        email,
        phone: phone || undefined,
        customerNote: customerNote.trim() || undefined,
        eventDate,
        guestCount: guests,
        requirements,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      if (onSuccess) onSuccess()
      else setDone(true)
    },
  })

  if (done && !onSuccess) {
    return (
      <p className="text-sm leading-relaxed text-[var(--public-text-muted)]">
        Inquiry received — not confirmed until our events team sends a quotation.
      </p>
    )
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        mutation.mutate()
      }}
    >
      <Input
        label="Event date"
        name="eventDate"
        type="date"
        value={eventDate}
        onChange={(e) => setEventDate(e.target.value)}
        required
      />
      <Input
        label="Guest count"
        name="guestCount"
        type="number"
        min={1}
        value={guestCount}
        onChange={(e) => setGuestCount(e.target.value)}
        required
      />
      <Input
        label="Contact name"
        name="contactName"
        value={contactName}
        onChange={(e) => setContactName(e.target.value)}
        required
      />
      <Input
        label="Email"
        name="email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input label="Phone" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <CustomerNoteField value={customerNote} onChange={setCustomerNote} />
      <Input
        label="Requirements (optional)"
        name="requirements"
        value={requirements}
        onChange={(e) => setRequirements(e.target.value)}
      />
      <p className="text-xs text-[var(--public-text-muted)]">
        Inquiries are not confirmed until our events team sends a quotation.
      </p>
      {mutation.error ? (
        <p className="text-sm text-red-600" role="alert">
          {(mutation.error as Error).message}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={mutation.isPending}>
        {mutation.isPending ? 'Sending…' : 'Submit inquiry'}
      </Button>
    </form>
  )
}