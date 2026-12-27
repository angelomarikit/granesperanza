import { useMutation } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'

import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { Select } from '@/core/ui/Select'
import { CustomerNoteField } from '@/public/booking/forms/CustomerNoteField'
import {
  hotelRoomDescription,
  publicHotelRoomTypes,
  type PublicHotelRoomType,
} from '@/public/data/hotelRoomTypes'
import { requestHotelStay } from '@/public/data/publicBooking'

export function HotelBookingForm({ onSuccess }: { onSuccess?: () => void }) {
  const id = useId()
  const submitting = useRef(false)
  const request = useRef<{ fingerprint: string; key: string } | null>(null)
  const [done, setDone] = useState(false)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomType, setRoomType] = useState<PublicHotelRoomType | ''>('')
  const [guests, setGuests] = useState(1)
  const [extraBed, setExtraBed] = useState(false)
  const [guestName, setGuestName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  const validDates = Boolean(checkIn && checkOut && checkOut > checkIn)
  const selected = publicHotelRoomTypes.find((room) => room.name === roomType)
  const capacity = selected ? selected.guests + (extraBed ? selected.extraBeds : 0) : 5
  const exceedsCapacity = Boolean(selected && guests > capacity)

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!roomType || !guestName.trim() || !email.trim()) {
        throw new Error('Select a room type and enter guest details.')
      }
      if (!validDates) {
        throw new Error('Choose a check-out date after your check-in date.')
      }
      if (exceedsCapacity) {
        throw new Error('The number of guests exceeds the capacity of the selected room.')
      }
      const input = {
        roomType,
        checkIn,
        checkOut,
        guestName: guestName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        guests,
        extraBeds: extraBed ? 1 : 0,
        customerNote: customerNote.trim() || undefined,
      }
      const fingerprint = JSON.stringify(input)
      if (request.current?.fingerprint !== fingerprint) {
        request.current = { fingerprint, key: crypto.randomUUID() }
      }
      const result = await requestHotelStay({ ...input, idempotencyKey: request.current.key })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      if (onSuccess) onSuccess()
      else setDone(true)
    },
    onSettled: () => {
      submitting.current = false
    },
  })

  if (done && !onSuccess) {
    return (
      <p className="text-sm leading-relaxed text-[var(--public-text-muted)]" role="status">
        Your booking request has been received. Our customer service team will contact you to confirm your stay and assign a room.
      </p>
    )
  }

  const pending = bookMutation.isPending

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (submitting.current) return
        submitting.current = true
        bookMutation.mutate()
      }}
    >
      <fieldset className="min-w-0 space-y-3" disabled={pending}>
        <legend className="mb-2 text-sm font-medium text-[var(--color-text)]">Room type</legend>
        <div className="divide-y divide-[var(--public-border)] overflow-hidden rounded-lg border border-[var(--public-border)]">
          {publicHotelRoomTypes.map((room, index) => (
            <label
              key={room.name}
              htmlFor={`${id}-room-${index}`}
              className={`flex cursor-pointer items-start gap-3 px-3 py-3 text-sm ${
                roomType === room.name
                  ? 'bg-[var(--color-ivory)] ring-1 ring-inset ring-[var(--color-primary)]'
                  : ''
              }`}
            >
              <input
                id={`${id}-room-${index}`}
                type="radio"
                name="roomType"
                value={room.name}
                checked={roomType === room.name}
                required
                onChange={() => {
                  setRoomType(room.name)
                  bookMutation.reset()
                }}
                className="mt-1 shrink-0 accent-[var(--color-primary)]"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-[var(--color-text)]">{room.name}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[var(--public-text-muted)]">
                  {hotelRoomDescription(room)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Check-in"
          name="checkIn"
          type="date"
          value={checkIn}
          disabled={pending}
          onChange={(e) => setCheckIn(e.target.value)}
          required
        />
        <Input
          label="Check-out"
          name="checkOut"
          type="date"
          value={checkOut}
          disabled={pending}
          min={checkIn || undefined}
          onChange={(e) => setCheckOut(e.target.value)}
          required
        />
      </div>
      {checkIn && checkOut && !validDates ? (
        <p className="text-sm text-red-700" role="alert">
          Choose a check-out date after your check-in date.
        </p>
      ) : null}

      <Select
        label="Number of guests"
        name="guests"
        value={String(guests)}
        disabled={pending}
        onChange={(e) => setGuests(Number(e.target.value))}
        options={[1, 2, 3, 4, 5].map((n) => ({
          value: String(n),
          label: n === 1 ? '1 guest' : `${n} guests`,
        }))}
      />
      <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
        <input
          type="checkbox"
          name="extraBed"
          checked={extraBed}
          disabled={pending}
          onChange={(e) => setExtraBed(e.target.checked)}
        />
        Request 1 extra bed
      </label>
      {exceedsCapacity && selected ? (
        <p className="text-sm text-red-700" role="alert">
          {selected.name} accommodates {selected.guests} persons and can add 1 extra bed.
          Choose a different room type or reduce the number of guests.
        </p>
      ) : null}

      <Input
        label="Guest name"
        name="guestName"
        value={guestName}
        maxLength={200}
        disabled={pending}
        onChange={(e) => setGuestName(e.target.value)}
        required
      />
      <Input
        label="Email"
        name="email"
        type="email"
        value={email}
        maxLength={320}
        disabled={pending}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        label="Phone"
        name="phone"
        value={phone}
        maxLength={50}
        disabled={pending}
        onChange={(e) => setPhone(e.target.value)}
      />
      <CustomerNoteField value={customerNote} onChange={setCustomerNote} />
      <p className="text-sm text-[var(--public-text-muted)]">
        Send a booking request and our customer service team will contact you to confirm your stay.
      </p>
      {bookMutation.error ? (
        <p className="text-sm text-red-700" role="alert">
          {(bookMutation.error as Error).message}
        </p>
      ) : null}
      <Button
        type="submit"
        className="w-full"
        disabled={pending || !roomType || !validDates || exceedsCapacity}
      >
        {pending ? 'Sending…' : 'Send booking request'}
      </Button>
    </form>
  )
}
