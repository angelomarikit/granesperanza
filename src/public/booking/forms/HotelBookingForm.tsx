import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { CustomerNoteField } from '@/public/booking/forms/CustomerNoteField'
import { Select } from '@/core/ui/Select'
import { bookHotelStay, fetchHotelAvailability } from '@/public/data/publicBooking'
import { formatMinorUnits } from '@/lib/money'

export function HotelBookingForm({ onSuccess }: { onSuccess?: () => void }) {
  const queryClient = useQueryClient()
  const [done, setDone] = useState(false)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomTypeId, setRoomTypeId] = useState('')
  const [guestName, setGuestName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  const availabilityQuery = useQuery({
    queryKey: ['public-hotel-avail', checkIn, checkOut],
    queryFn: () => fetchHotelAvailability(checkIn, checkOut),
    enabled: Boolean(checkIn && checkOut && checkOut > checkIn),
  })

  const options = availabilityQuery.data?.data ?? []

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!roomTypeId || !guestName.trim() || !email.trim()) {
        throw new Error('Select a room type and enter guest details.')
      }
      const result = await bookHotelStay({
        roomTypeId,
        checkIn,
        checkOut,
        guestName,
        email,
        phone: phone || undefined,
        customerNote: customerNote.trim() || undefined,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      if (onSuccess) onSuccess()
      else setDone(true)
    },
    onError: (error: Error) => {
      if (error.message.includes('no availability')) {
        setRoomTypeId('')
        void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
      }
    },
  })

  if (done && !onSuccess) {
    return (
      <p className="text-sm leading-relaxed text-[var(--public-text-muted)]">
        Your stay is reserved for the selected dates if availability was still open at submission.
      </p>
    )
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        bookMutation.mutate()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Check-in"
          name="checkIn"
          type="date"
          value={checkIn}
          onChange={(e) => {
            setCheckIn(e.target.value)
            setRoomTypeId('')
          }}
          required
        />
        <Input
          label="Check-out"
          name="checkOut"
          type="date"
          value={checkOut}
          onChange={(e) => {
            setCheckOut(e.target.value)
            setRoomTypeId('')
          }}
          required
        />
      </div>
      {availabilityQuery.isFetching ? (
        <p className="text-sm text-[var(--public-text-muted)]">Checking availability…</p>
      ) : availabilityQuery.data?.error ? (
        <p className="text-sm text-red-600" role="alert">
          {availabilityQuery.data.error}
        </p>
      ) : (
        <Select
          label="Room type"
          name="roomType"
          value={roomTypeId}
          onChange={(e) => setRoomTypeId(e.target.value)}
          options={[
            {
              value: '',
              label: checkIn && checkOut ? 'Select room type…' : 'Choose dates first',
            },
            ...options
              .filter((o) => Number(o.available_rooms) > 0)
              .map((o) => ({
                value: o.room_type_id,
                label: `${o.room_type_name} · ${formatMinorUnits(o.base_rate_minor)}/night · ${o.available_rooms} left`,
              })),
          ]}
        />
      )}
      <Input
        label="Guest name"
        name="guestName"
        value={guestName}
        onChange={(e) => setGuestName(e.target.value)}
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
      {bookMutation.error ? (
        <p className="text-sm text-red-600" role="alert">
          {(bookMutation.error as Error).message}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={bookMutation.isPending || !roomTypeId}>
        {bookMutation.isPending ? 'Booking…' : 'Confirm reservation'}
      </Button>
    </form>
  )
}