import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'

import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { CustomerNoteField } from '@/public/booking/forms/CustomerNoteField'
import {
  hotelRoomDescription,
  isHotelRoomAvailable,
  sortHotelRoomTypes,
} from '@/public/data/hotelRoomTypes'
import { bookHotelStay, fetchHotelAvailability } from '@/public/data/publicBooking'
import { formatMinorUnits } from '@/lib/money'

export function HotelBookingForm({ onSuccess }: { onSuccess?: () => void }) {
  const queryClient = useQueryClient()
  const id = useId()
  const submitting = useRef(false)
  const [done, setDone] = useState(false)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomTypeId, setRoomTypeId] = useState('')
  const [guestName, setGuestName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  const validDates = Boolean(checkIn && checkOut && checkOut > checkIn)
  const availabilityQuery = useQuery({
    queryKey: ['public-hotel-avail', checkIn, checkOut],
    queryFn: () => fetchHotelAvailability(checkIn, checkOut),
    enabled: validDates,
    staleTime: 0,
  })

  const catalogQuery = useQuery({
    queryKey: ['public-hotel-avail', 'catalog'],
    queryFn: () => fetchHotelAvailability(null, null),
    staleTime: 0,
  })

  const datedError =
    availabilityQuery.data?.error ??
    (availabilityQuery.error ? availabilityQuery.error.message || 'Unable to check availability.' : null)
  const catalogError =
    catalogQuery.data?.error ??
    (catalogQuery.error ? catalogQuery.error.message || 'Unable to load room types.' : null)
  const availabilityError = validDates ? datedError : catalogError
  const ready = validDates && !availabilityQuery.isFetching && !datedError && Boolean(availabilityQuery.data?.data)
  const catalog = catalogQuery.data?.data ?? []
  const options = ready
    ? sortHotelRoomTypes(availabilityQuery.data?.data ?? [])
    : sortHotelRoomTypes(catalog)
  const selected = options.find((o) => o.room_type_id === roomTypeId)
  const selectedAvailable = ready && selected ? isHotelRoomAvailable(selected) : false
  const missingTypes = ready || catalogQuery.data?.data
    ? ['Queen', 'Deluxe', 'Queen Deluxe', 'Suite Deluxe'].filter(
        (name) => !options.some((o) => o.room_type_name.trim().toLowerCase() === name.toLowerCase()),
      )
    : []

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!roomTypeId || !guestName.trim() || !email.trim()) {
        throw new Error('Select a room type and enter guest details.')
      }
      if (!validDates) {
        throw new Error('Choose a check-out date after your check-in date.')
      }
      if (!selectedAvailable) {
        throw new Error('This room type is unavailable for the selected dates. Choose another room type or change your dates.')
      }

      const queryKey = ['public-hotel-avail', checkIn, checkOut]
      let fresh: Awaited<ReturnType<typeof fetchHotelAvailability>>
      try {
        fresh = await fetchHotelAvailability(checkIn, checkOut)
      } catch {
        fresh = { data: null, error: 'Unable to check availability. Please try again.' }
      }
      queryClient.setQueryData(queryKey, fresh)
      if (fresh.error) throw new Error(fresh.error)

      const current = fresh.data?.find((o) => o.room_type_id === roomTypeId)
      if (!current || !isHotelRoomAvailable(current)) {
        throw new Error('This room type is unavailable for the selected dates. Choose another room type or change your dates.')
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
      if (result.error) {
        void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
        throw new Error(result.error)
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
      if (onSuccess) onSuccess()
      else setDone(true)
    },
    onError: (error: Error) => {
      if (error.message.includes('no availability')) {
        setRoomTypeId('')
        void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
      }
    },
    onSettled: () => {
      submitting.current = false
    },
  })

  if (done && !onSuccess) {
    return (
      <p className="text-sm leading-relaxed text-[var(--public-text-muted)]">
        Your stay is reserved for the selected dates if availability was still open at submission.
      </p>
    )
  }

  const pending = bookMutation.isPending

  function changeDate(kind: 'checkIn' | 'checkOut', value: string) {
    if (kind === 'checkIn') setCheckIn(value)
    else setCheckOut(value)
    bookMutation.reset()
  }

  function changeRoom(value: string) {
    const room = options.find((o) => o.room_type_id === value)
    if (value && (!room || (ready && !isHotelRoomAvailable(room)))) return
    setRoomTypeId(value)
    bookMutation.reset()
  }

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
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Check-in"
          name="checkIn"
          type="date"
          value={checkIn}
          disabled={pending}
          onChange={(e) => changeDate('checkIn', e.target.value)}
          required
        />
        <Input
          label="Check-out"
          name="checkOut"
          type="date"
          value={checkOut}
          disabled={pending}
          onChange={(e) => changeDate('checkOut', e.target.value)}
          required
        />
      </div>
      {checkIn && checkOut && !validDates ? (
        <p className="text-sm text-red-700" role="alert">
          Choose a check-out date after your check-in date.
        </p>
      ) : null}

      <fieldset className="min-w-0 space-y-3" disabled={pending}>
        <legend className="mb-2 text-sm font-medium text-[var(--color-text)]">Room type</legend>
        {(validDates ? availabilityQuery.isFetching : catalogQuery.isFetching) ? (
          <p className="text-sm text-[var(--public-text-muted)]" role="status">
            {validDates ? 'Checking availability…' : 'Loading room types…'}
          </p>
        ) : !validDates ? (
          <p className="text-sm text-[var(--public-text-muted)]">
            Choose a room type and your dates to check availability.
          </p>
        ) : null}

        {availabilityError ? (
          <div className="space-y-2">
            <p className="text-sm text-red-700" role="alert">
              {availabilityError}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                bookMutation.reset()
                void catalogQuery.refetch()
                if (validDates) void availabilityQuery.refetch()
              }}
            >
              Try again
            </Button>
          </div>
        ) : null}

        {options.length > 0 ? (
          <div className="space-y-2">
            <ul
              aria-label="Room type details"
              className="divide-y divide-[var(--public-border)] overflow-hidden rounded-lg border border-[var(--public-border)]"
            >
              {options.map((o) => {
                const available = isHotelRoomAvailable(o)
                const description = hotelRoomDescription(o)
                const isSelected = o.room_type_id === roomTypeId
                const disabled = pending || (ready && !available)
                return (
                  <li
                    key={o.room_type_id}
                    className={isSelected ? 'bg-[var(--color-ivory)] ring-1 ring-inset ring-[var(--color-primary)]' : ''}
                  >
                    <label
                      htmlFor={`${id}-${o.room_type_id}`}
                      className={`flex items-start gap-3 px-3 py-2.5 text-sm ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <input
                        id={`${id}-${o.room_type_id}`}
                        type="radio"
                        name="roomType"
                        value={o.room_type_id}
                        checked={isSelected}
                        disabled={disabled}
                        required
                        onChange={(e) => changeRoom(e.target.value)}
                        className="mt-1 shrink-0 accent-[var(--color-primary)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <span className="font-medium text-[var(--color-text)]">{o.room_type_name}</span>
                          {ready ? (
                            <span className={available ? 'text-[var(--color-text)]' : 'font-medium text-[var(--public-text-muted)]'}>
                              {available ? `${o.available_rooms} left` : 'Unavailable'}
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--public-text-muted)]">
                          {description ? `${description} · ` : ''}
                          {formatMinorUnits(o.base_rate_minor)}/night
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
            {options.some((o) => hotelRoomDescription(o)) ? (
              <p className="text-xs leading-relaxed text-[var(--public-text-muted)]">
                One extra bed accommodates one additional guest. Request it from the hotel; any
                extra-bed charge is added to your folio at check-in.
              </p>
            ) : null}
            {ready && !options.some(isHotelRoomAvailable) ? (
              <p className="text-sm text-[var(--public-text-muted)]" role="status">
                No rooms are available for the selected dates. Choose different dates.
              </p>
            ) : ready && options.some((o) => !isHotelRoomAvailable(o)) ? (
              <p className="text-xs leading-relaxed text-[var(--public-text-muted)]">
                Unavailable room types have no rooms open for the selected dates.
              </p>
            ) : null}
            {ready && roomTypeId && !selectedAvailable && !bookMutation.error ? (
              <p className="text-sm text-red-700" role="alert">
                Your selected room type is no longer available. Choose another room type or change your dates.
              </p>
            ) : null}
          </div>
        ) : null}
        {missingTypes.length > 0 ? (
          <p className="text-sm text-[var(--public-text-muted)]" role="status">
            Not currently offered for online booking: {missingTypes.join(', ')}. Please contact the hotel about these room types.
          </p>
        ) : null}
        {ready && options.length === 0 ? (
          <p className="text-sm text-[var(--public-text-muted)]" role="status">
            No rooms are available for the selected dates. Choose different dates.
          </p>
        ) : null}
      </fieldset>
      <Input
        label="Guest name"
        name="guestName"
        value={guestName}
        disabled={pending}
        onChange={(e) => setGuestName(e.target.value)}
        required
      />
      <Input
        label="Email"
        name="email"
        type="email"
        value={email}
        disabled={pending}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input
        label="Phone"
        name="phone"
        value={phone}
        disabled={pending}
        onChange={(e) => setPhone(e.target.value)}
      />
      <CustomerNoteField value={customerNote} onChange={setCustomerNote} />
      {bookMutation.error &&
      !(validDates && availabilityError && bookMutation.error.message === availabilityError) ? (
        <p className="text-sm text-red-700" role="alert">
          {(bookMutation.error as Error).message}
        </p>
      ) : null}
      <Button
        type="submit"
        className="w-full"
        disabled={pending || !ready || !selectedAvailable}
      >
        {pending ? 'Booking…' : 'Confirm reservation'}
      </Button>
    </form>
  )
}
