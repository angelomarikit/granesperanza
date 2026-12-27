import { useMutation } from '@tanstack/react-query'
import { Minus, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  addHotelExtraBeds,
  cancelHotelStay,
  checkInHotelStay,
  checkOutHotelStay,
  createHotelReservation,
  markHotelRoomReady,
} from '@/core/data/hotel-allocation'
import {
  extraBedLimit,
  roomTileBand,
  type AllocationRoom,
} from '@/domains/hotel/hotel-allocation-types'
import { RoomStatusControls } from '@/domains/hotel/components/RoomStatusControls'
import { formatMinorUnits, parseMajorToMinor } from '@/lib/money'
import { cn } from '@/lib/utils'

function nightsBetween(from: string, to: string) {
  const a = new Date(from + 'T00:00:00Z').getTime()
  const b = new Date(to + 'T00:00:00Z').getTime()
  return Math.max(0, Math.round((b - a) / 86400000))
}

function HotelStepper({
  label,
  value,
  onChange,
  min = 0,
  max,
  disabled,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  disabled?: boolean
}) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
        {label}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={disabled || value <= min}
          className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] text-[var(--hotel-text)] disabled:opacity-40"
          onClick={() => onChange(Math.max(min, value - 1))}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="hotel-tabular w-8 text-center text-sm font-semibold">{value}</span>
        <button
          type="button"
          disabled={disabled || (max != null && value >= max)}
          className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] text-[var(--hotel-text)] disabled:opacity-40"
          onClick={() => onChange(max != null ? Math.min(max, value + 1) : value + 1)}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

function PrimaryBtn({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full rounded-[8px] bg-[var(--hotel-primary)] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--hotel-primary-mid)] disabled:opacity-50"
    >
      {children}
    </button>
  )
}

function SecondaryBtn({
  children,
  disabled,
  onClick,
  title,
}: {
  children: React.ReactNode
  disabled?: boolean
  onClick?: () => void
  title?: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      onClick={onClick}
      className="w-full rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] px-3 py-2.5 text-sm font-semibold text-[var(--hotel-text)] transition hover:border-[#c9cac3] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  )
}

function Field({
  label,
  ...props
}: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = props.name ?? label.replace(/\s/g, '-').toLowerCase()
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
        {label}
      </span>
      <input
        id={id}
        className="hotel-tabular w-full rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] px-3 py-2 text-sm outline-none focus:border-[var(--hotel-primary)]"
        {...props}
      />
    </label>
  )
}

function PanelBody({
  room,
  branchId,
  onUpdated,
  onClose,
}: {
  room: AllocationRoom
  branchId: string
  onUpdated: () => void
  onClose?: () => void
}) {
  const [guestName, setGuestName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [bookingSource, setBookingSource] = useState('walk_in')
  const [specialRequests, setSpecialRequests] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)
  const [extraBeds, setExtraBeds] = useState(0)
  const [addedBeds, setAddedBeds] = useState(0)
  const [addedAdults, setAddedAdults] = useState(1)
  const [addedChildren, setAddedChildren] = useState(0)
  const [checkoutPayment, setCheckoutPayment] = useState('cash')
  const [checkoutAmount, setCheckoutAmount] = useState('')
  const [error, setError] = useState<string | null>(null)

  const [previousRoom, setPreviousRoom] = useState<AllocationRoom | null>(null)
  if (previousRoom !== room) {
    setPreviousRoom(room)
    setGuestName(room.guest_name ?? '')
    setAdults(room.adults ?? 2)
    setChildren(room.children ?? 0)
    setExtraBeds(room.extra_beds ?? 0)
    setAddedBeds(0)
    setAddedAdults(room.adults ?? 1)
    setAddedChildren(room.children ?? 0)
    setCheckIn(room.check_in ?? '')
    setCheckOut(room.check_out ?? '')
    if (room.balance_minor) setCheckoutAmount(String(room.balance_minor / 100))
    setError(null)
  }

  const totalGuests = adults + children
  const bedLimit = extraBedLimit(room)
  const extraBedRate = room.extra_bed_minor ?? 0
  const extraBedMinor = extraBeds * extraBedRate
  const capacity = room.max_guests + extraBeds
  const overCapacity = totalGuests > capacity || extraBeds > bedLimit
  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0
  const band = roomTileBand(room)

  const estimatedMinor = useMemo(() => {
    if (nights <= 0) return 0
    return room.base_rate_minor * nights
  }, [room.base_rate_minor, nights])

  const maxChildren = Math.max(0, capacity - adults)
  const maxAdults = Math.max(1, capacity - children)

  const reserveMutation = useMutation({
    mutationFn: async (checkInNow: boolean) => {
      const result = await createHotelReservation({
        branchId,
        roomId: room.room_id,
        guestName,
        checkIn,
        checkOut,
        adults,
        children,
        guestPhone: phone || undefined,
        guestEmail: email || undefined,
        bookingSource,
        specialRequests: specialRequests || undefined,
        checkInNow,
        extraBeds,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => onUpdated(),
    onError: (e: Error) => setError(e.message),
  })

  const checkInMutation = useMutation({
    mutationFn: async () => {
      if (!room.stay_id) throw new Error('No stay')
      const { error: err } = await checkInHotelStay(room.stay_id, {
        extraBeds,
        adults,
        children,
      })
      if (err) throw new Error(err)
    },
    onSuccess: () => onUpdated(),
    onError: (e: Error) => setError(e.message),
  })

  const addBedsMutation = useMutation({
    mutationFn: async () => {
      if (!room.stay_id) throw new Error('No stay')
      const { error: err } = await addHotelExtraBeds({
        stayId: room.stay_id,
        extraBeds: addedBeds,
        expectedExtraBeds: room.extra_beds ?? 0,
        adults: addedAdults,
        children: addedChildren,
      })
      if (err) throw new Error(err)
    },
    onSuccess: () => onUpdated(),
    onError: (e: Error) => setError(e.message),
  })

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!room.stay_id) throw new Error('No stay')
      const minor =
        parseMajorToMinor(checkoutAmount) ?? (room.balance_minor > 0 ? room.balance_minor : 0)
      const { error: err } = await checkOutHotelStay(room.stay_id, checkoutPayment, minor)
      if (err) throw new Error(err)
    },
    onSuccess: () => {
      onUpdated()
      onClose?.()
    },
    onError: (e: Error) => setError(e.message),
  })

  const cancelMutation = useMutation({
    mutationFn: async () => {
      if (!room.stay_id) throw new Error('No stay')
      const { error: err } = await cancelHotelStay(room.stay_id)
      if (err) throw new Error(err)
    },
    onSuccess: () => onUpdated(),
    onError: (e: Error) => setError(e.message),
  })

  const readyMutation = useMutation({
    mutationFn: async () => {
      const { error: err } = await markHotelRoomReady(room.room_id)
      if (err) throw new Error(err)
    },
    onSuccess: () => onUpdated(),
    onError: (e: Error) => setError(e.message),
  })

  const isOccupied = room.display_status === 'occupied'
  const isReserved = room.display_status === 'reserved'
  const isAvailable = room.display_status === 'available'
  const isCleaning = room.display_status === 'cleaning'
  const isMaintenance = room.display_status === 'maintenance'
  const editingStay = isAvailable || isReserved

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--hotel-border)] pb-4">
        <div className="min-w-0">
          <p className="hotel-tabular text-4xl font-semibold leading-none text-[var(--hotel-text)]">
            {room.room_number}
          </p>
          <p
            className="mt-2 inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: band.bandBg, color: band.bandText }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: band.dot }} />
            {band.label}
          </p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] p-1.5 text-[var(--hotel-text-muted)] hover:bg-[var(--hotel-bg)] lg:hidden"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Type</dt>
          <dd className="font-medium">{room.room_type_name}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Capacity</dt>
          <dd className="hotel-tabular font-medium">
            {room.max_guests} guests{bedLimit > 0 ? ' + extra bed' : ''}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Rate</dt>
          <dd className="hotel-tabular font-medium">{formatMinorUnits(room.base_rate_minor)}/night</dd>
        </div>
      </dl>

      {error ? (
        <p className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {editingStay ? (
        <>
          <Field label="Guest name" name="guest" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Field label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <label className="block space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
              Booking source
            </span>
            <select
              value={bookingSource}
              onChange={(e) => setBookingSource(e.target.value)}
              className="w-full rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] px-3 py-2 text-sm"
            >
              <option value="walk_in">Walk-in</option>
              <option value="phone">Phone</option>
              <option value="online">Online</option>
              <option value="ota">OTA / partner</option>
            </select>
          </label>
          <Field
            label="Special requests"
            name="requests"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <HotelStepper
              label="Adults"
              value={adults}
              min={1}
              max={maxAdults}
              onChange={(n) => setAdults(n)}
            />
            <HotelStepper
              label="Children"
              value={children}
              min={0}
              max={maxChildren}
              onChange={(n) => setChildren(n)}
            />
          </div>
          <div className="space-y-2 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-3">
            {bedLimit > 0 || extraBeds > 0 ? (
              <>
                <HotelStepper
                  label="Add extra bed"
                  value={extraBeds}
                  min={0}
                  max={bedLimit}
                  disabled={reserveMutation.isPending || checkInMutation.isPending}
                  onChange={setExtraBeds}
                />
                <p className="text-xs text-[var(--hotel-text-muted)]">
                  {formatMinorUnits(extraBedRate)} per extra bed for the whole stay.
                  {' '}Maximum {bedLimit} per room.
                </p>
                {extraBeds > 0 ? (
                  <p className="hotel-tabular text-xs font-medium text-[var(--hotel-text)]">
                    Extra bed charge: {formatMinorUnits(extraBedMinor)}
                    {isAvailable ? ' · charged at check-in' : ' · added to folio on arrival'}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-xs text-[var(--hotel-text-muted)]">
                Extra beds are not available for this room type.
              </p>
            )}
          </div>
          <CapacityBar total={totalGuests} max={capacity} over={totalGuests > capacity} />
          {totalGuests > capacity ? (
            <p className="text-xs text-red-700">Reduce the guest count or add an available extra bed.</p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Check-in" name="in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
            <Field label="Check-out" name="out" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
          </div>
          {nights > 0 ? (
            <p className="text-xs text-[var(--hotel-text-muted)]">
              <span className="hotel-tabular">{nights}</span> night(s) · est.{' '}
              <span className="hotel-tabular">{formatMinorUnits(estimatedMinor)}</span> room charges
              {extraBeds > 0 ? (
                <>
                  {' '}· <span className="hotel-tabular">{formatMinorUnits(estimatedMinor + extraBedMinor)}</span> estimated total
                </>
              ) : null}
            </p>
          ) : null}
        </>
      ) : (
        <>
          {room.guest_name ? (
            <div>
              <p className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Primary guest</p>
              <p className="text-base font-semibold">{room.guest_name}</p>
            </div>
          ) : null}
          {room.check_in || room.check_out ? (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Check-in</p>
                <p className="hotel-tabular font-medium">{room.check_in ?? '—'}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Check-out</p>
                <p className="hotel-tabular font-medium">{room.check_out ?? '—'}</p>
              </div>
            </div>
          ) : null}
          {room.adults != null ? (
            <CapacityBar
              total={(room.adults ?? 0) + (room.children ?? 0)}
              max={room.max_guests + (room.extra_beds ?? 0)}
              over={false}
            />
          ) : null}
          {room.stay_id ? (
            <p className="text-sm text-[var(--hotel-text-muted)]">
              Extra beds: <span className="hotel-tabular font-semibold text-[var(--hotel-text)]">{room.extra_beds ?? 0}</span>
            </p>
          ) : null}
          {isOccupied && room.stay_id && (room.extra_beds ?? 0) < bedLimit ? (
            <div className="space-y-3 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-3">
              <HotelStepper
                label="Add extra bed"
                value={addedBeds}
                min={0}
                max={bedLimit - (room.extra_beds ?? 0)}
                disabled={addBedsMutation.isPending}
                onChange={(n) => {
                  setAddedBeds(n)
                  if (n === 0) {
                    setAddedAdults(room.adults ?? 1)
                    setAddedChildren(room.children ?? 0)
                  }
                }}
              />
              <p className="text-xs text-[var(--hotel-text-muted)]">
                {formatMinorUnits(extraBedRate)} per extra bed for the whole stay.
              </p>
              {addedBeds > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <HotelStepper
                      label="Adults"
                      value={addedAdults}
                      min={1}
                      max={Math.max(1, room.max_guests + (room.extra_beds ?? 0) + addedBeds - addedChildren)}
                      disabled={addBedsMutation.isPending}
                      onChange={setAddedAdults}
                    />
                    <HotelStepper
                      label="Children"
                      value={addedChildren}
                      min={0}
                      max={Math.max(0, room.max_guests + (room.extra_beds ?? 0) + addedBeds - addedAdults)}
                      disabled={addBedsMutation.isPending}
                      onChange={setAddedChildren}
                    />
                  </div>
                  <SecondaryBtn
                    disabled={
                      addBedsMutation.isPending ||
                      checkoutMutation.isPending ||
                      addedAdults + addedChildren > room.max_guests + (room.extra_beds ?? 0) + addedBeds
                    }
                    onClick={() => addBedsMutation.mutate()}
                  >
                    Add extra bed · {formatMinorUnits(addedBeds * extraBedRate)}
                  </SecondaryBtn>
                </>
              ) : null}
            </div>
          ) : null}
          {isOccupied && room.balance_minor > 0 ? (
            <p className="text-sm text-[var(--hotel-text-muted)]">
              Folio balance: <span className="hotel-tabular font-semibold text-[var(--hotel-text)]">{formatMinorUnits(room.balance_minor)}</span>
            </p>
          ) : null}
        </>
      )}

      <section
        hidden={
          isMaintenance &&
          !(room.stay_id && room.stay_status === 'confirmed')
        }
        className={cn(
          'space-y-2 border-t border-[var(--hotel-border)] pt-4',
          isMaintenance && !(room.stay_id && room.stay_status === 'confirmed') && 'hidden',
        )}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">Actions</p>

        {isAvailable ? (
          <>
            <SecondaryBtn
              disabled={reserveMutation.isPending || overCapacity || !guestName || !checkIn || !checkOut}
              onClick={() => reserveMutation.mutate(false)}
            >
              Reserve room
            </SecondaryBtn>
            <PrimaryBtn
              disabled={reserveMutation.isPending || overCapacity || !guestName || !checkIn || !checkOut}
              onClick={() => reserveMutation.mutate(true)}
            >
              Confirm check-in
            </PrimaryBtn>
          </>
        ) : null}

        {isReserved && room.stay_id ? (
          <>
            <PrimaryBtn
              disabled={
                checkInMutation.isPending ||
                (overCapacity &&
                  !(
                    extraBeds === 0 &&
                    (room.extra_beds ?? 0) === 0 &&
                    adults === room.adults &&
                    children === room.children
                  ))
              }
              onClick={() => checkInMutation.mutate()}
            >
              Confirm arrival
            </PrimaryBtn>
            <SecondaryBtn disabled title="Reservation editing opens from the guest folio workflow">
              Edit reservation
            </SecondaryBtn>
            <SecondaryBtn disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate()}>
              Cancel reservation
            </SecondaryBtn>
          </>
        ) : null}

        {isOccupied && room.stay_id ? (
          <>
            <Link
              to={`/internal/hotel/folio/${room.stay_id}`}
              className="block w-full rounded-[8px] bg-[var(--hotel-primary)] px-3 py-2.5 text-center text-sm font-semibold text-white"
            >
              View guest account
            </Link>
            <Link
              to={`/internal/pos?chargeStay=${room.stay_id}`}
              className="block w-full rounded-[8px] border border-[var(--hotel-border)] px-3 py-2.5 text-center text-sm font-semibold"
            >
              Charge to room
            </Link>
            <SecondaryBtn disabled title="Guest count updates after check-in require a folio adjustment — coming soon">
              Update guest count
            </SecondaryBtn>
            <SecondaryBtn disabled title="Extend stay from folio — coming soon">
              Extend stay
            </SecondaryBtn>
            <div className="space-y-2 rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-3">
              <label className="block space-y-1 text-sm">
                <span className="text-[11px] font-semibold uppercase text-[var(--hotel-text-muted)]">Checkout payment</span>
                <select
                  value={checkoutPayment}
                  onChange={(e) => setCheckoutPayment(e.target.value)}
                  className="w-full rounded-[8px] border border-[var(--hotel-border)] bg-white px-2 py-1.5 text-sm"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="transfer">Transfer</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <Field
                label="Payment (PHP)"
                name="amt"
                value={checkoutAmount}
                onChange={(e) => setCheckoutAmount(e.target.value)}
              />
              <PrimaryBtn disabled={checkoutMutation.isPending || addBedsMutation.isPending} onClick={() => checkoutMutation.mutate()}>
                Process checkout
              </PrimaryBtn>
            </div>
          </>
        ) : null}

        {isCleaning ? (
          <>
            <SecondaryBtn disabled title="Assignment workflow managed in housekeeping">
              Start cleaning
            </SecondaryBtn>
            <PrimaryBtn disabled={readyMutation.isPending} onClick={() => readyMutation.mutate()}>
              Mark as ready
            </PrimaryBtn>
          </>
        ) : null}

        {isMaintenance && room.stay_id && room.stay_status === 'confirmed' ? (
          <SecondaryBtn disabled={cancelMutation.isPending} onClick={() => cancelMutation.mutate()}>
            Cancel reservation
          </SecondaryBtn>
        ) : null}
      </section>

      <RoomStatusControls
        key={`${branchId}:${room.room_id}`}
        room={room}
        branchId={branchId}
        disabled={
          reserveMutation.isPending ||
          checkInMutation.isPending ||
          checkoutMutation.isPending ||
          cancelMutation.isPending ||
          readyMutation.isPending
        }
      />
    </div>
  )
}

function CapacityBar({ total, max, over }: { total: number; max: number; over: boolean }) {
  const pct = max > 0 ? Math.min(100, (total / max) * 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-[var(--hotel-text-muted)]">Occupancy</span>
        <span className={cn('hotel-tabular font-semibold', over && 'text-red-700')}>
          {total} / {max} guests
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-sm bg-[var(--hotel-border)]">
        <div
          className={cn('h-full rounded-sm transition-all', over ? 'bg-red-500' : 'bg-[var(--hotel-primary)]')}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export function RoomManagementPanel({
  room,
  branchId,
  onClose,
  onUpdated,
}: {
  room: AllocationRoom | null
  branchId: string
  onClose: () => void
  onUpdated: () => void
}) {
  if (!room) {
    return (
      <aside
        className="hidden w-[min(100%,320px)] shrink-0 rounded-[var(--hotel-radius)] border border-dashed border-[var(--hotel-border)] bg-[var(--hotel-surface)]/60 px-4 py-8 text-center lg:block"
        aria-hidden
      >
        <p className="text-sm text-[var(--hotel-text-muted)]">Select a room on the board to manage stay details and actions.</p>
      </aside>
    )
  }

  return (
    <>
      <aside className="hotel-ops-card hidden h-fit max-h-[calc(100vh-10rem)] w-[min(100%,320px)] shrink-0 overflow-y-auto rounded-[var(--hotel-radius)] p-4 lg:sticky lg:top-4 lg:block">
        <PanelBody room={room} branchId={branchId} onUpdated={onUpdated} />
      </aside>

      <button
        type="button"
        className="fixed inset-0 z-30 bg-[#24372e]/35 lg:hidden"
        aria-label="Dismiss room panel"
        onClick={onClose}
      />
      <div className="fixed inset-x-0 bottom-0 z-40 max-h-[85vh] overflow-y-auto rounded-t-[12px] border border-[var(--hotel-border)] bg-[var(--hotel-surface)] p-4 shadow-[0_-8px_24px_rgba(36,55,46,0.12)] lg:hidden">
        <PanelBody room={room} branchId={branchId} onUpdated={onUpdated} onClose={onClose} />
      </div>
    </>
  )
}