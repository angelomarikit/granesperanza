import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import type { CalendarEvent } from '@/core/calendar/types'
import { BillingCalendar, BookingListDialog, BookingPaymentCell, useBranchBookingBilling } from '@/domains/billing/BillingCalendar'
import type { BillingRef } from '@/core/data/billing'
import { eachDateKeyUntil, manilaDateKey } from '@/core/calendar/utils'
import {
  bookHotelStay,
  createHotelRoom,
  createRoomType,
  fetchHotelRooms,
  fetchHotelStays,
  fetchRoomTypes,
} from '@/core/data/hotel'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { HotelInventorySettings } from '@/domains/hotel/components/HotelInventorySettings'
import { currentMonthBounds, formatManilaDate } from '@/lib/dates'

function overlapsVisible(dateKey: string, from: string, to: string) {
  return dateKey >= from && dateKey <= to
}
import { parseMajorToMinor } from '@/lib/money'

export function HotelStaysPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const [billingTarget, setBillingTarget] = useState<BillingRef | null>(null)
  const billingQuery = useBranchBookingBilling(branch?.id)
  const { push } = useToast()

  const [typeName, setTypeName] = useState('')
  const [baseRate, setBaseRate] = useState('')
  const [roomNumber, setRoomNumber] = useState('')
  const [roomTypeId, setRoomTypeId] = useState('')
  const [guestName, setGuestName] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [bookRoomId, setBookRoomId] = useState('')
  const [range, setRange] = useState(currentMonthBounds)
  const onRangeChange = useCallback((r: { from: string; to: string }) => {
    setRange({ from: r.from, to: r.to })
  }, [])

  const typesQuery = useQuery({
    queryKey: ['room-types', branch?.id],
    queryFn: () => fetchRoomTypes(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const roomsQuery = useQuery({
    queryKey: ['hotel-rooms', branch?.id],
    queryFn: () => fetchHotelRooms(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const staysQuery = useQuery({
    queryKey: ['hotel-stays', branch?.id],
    queryFn: () => fetchHotelStays(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const addTypeMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      const minor = parseMajorToMinor(baseRate)
      if (!typeName || minor == null) throw new Error('Type name and rate required')
      const { error } = await createRoomType(branch, {
        name: typeName,
        baseRateMinor: minor,
        maxGuests: 2,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Room type added', 'success')
      void queryClient.invalidateQueries({ queryKey: ['room-types', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-inventory-settings', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const addRoomMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!roomTypeId || !roomNumber) throw new Error('Select type and room number')
      const { error } = await createHotelRoom(branch, {
        roomTypeId,
        roomNumber,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Room added', 'success')
      void queryClient.invalidateQueries({ queryKey: ['hotel-rooms', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-inventory-settings', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!branch) throw new Error('No workspace')
      if (!bookRoomId || !guestName || !checkIn || !checkOut) {
        throw new Error('Fill guest, room, and dates')
      }
      const result = await bookHotelStay({
        branchId: branch.id,
        roomId: bookRoomId,
        guestName,
        checkIn,
        checkOut,
        confirm: true,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      push('Stay booked (confirmed)', 'success')
      void queryClient.invalidateQueries({ queryKey: ['hotel-stays', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  const types = typesQuery.data?.data ?? []
  const rooms = roomsQuery.data?.data ?? []
  const stays = staysQuery.data?.data ?? []
  const selectedBookRoom = rooms.find((r) => r.id === bookRoomId)
  const selectedBookRoomBlocked = Boolean(
    selectedBookRoom &&
      (selectedBookRoom.status === 'maintenance' ||
        selectedBookRoom.status === 'out_of_service' ||
        selectedBookRoom.housekeeping_status === 'maintenance'),
  )

  const calendarEvents = useMemo((): CalendarEvent[] => {
    const out: CalendarEvent[] = []
    for (const s of stays) {
      for (const night of eachDateKeyUntil(s.check_in, s.check_out)) {
        if (!overlapsVisible(night, range.from, range.to)) continue
        out.push({
          id: `${s.id}-${night}`,
          kind: 'stay',
          status: s.status,
          booking: { type: 'hotel', id: s.id },
          date: night,
          title: s.guest_name,
          subtitle: `Stay · ${s.status.replace(/_/g, ' ')}`,
          color: s.status === 'checked_in' ? 'teal' : s.status === 'cancelled' ? 'coral' : 'blue',
          description: `Check-in ${s.check_in} · Check-out ${s.check_out}`,
        })
      }
    }
    return out
  }, [stays, range.from, range.to])

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'hotel') {
    return (
      <EmptyState title="Hotel workspace required" description="Switch to Hotel Main." />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rooms & stays"
        description="Confirmed stays cannot overlap on the same room (Postgres exclusion constraint)."
      />

      <BillingCalendar
        events={calendarEvents}
        loading={staysQuery.isLoading}
        onRangeChange={onRangeChange}
        initialFocusDate={manilaDateKey(new Date())}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border bg-white p-6">
          <h2 className="text-sm font-semibold uppercase text-slate-600">Room type</h2>
          <Input label="Name" name="typeName" value={typeName} onChange={(e) => setTypeName(e.target.value)} />
          <Input label="Base rate PHP" name="baseRate" value={baseRate} onChange={(e) => setBaseRate(e.target.value)} />
          <Button type="button" onClick={() => addTypeMutation.mutate()}>Add type</Button>
        </section>
        <section className="space-y-3 rounded-xl border bg-white p-6">
          <h2 className="text-sm font-semibold uppercase text-slate-600">Physical room</h2>
          <Select
            label="Type"
            name="roomTypeId"
            value={roomTypeId}
            onChange={(e) => setRoomTypeId(e.target.value)}
            options={[
              { value: '', label: 'Select…' },
              ...types.map((t) => ({ value: t.id, label: t.name })),
            ]}
          />
          <Input label="Room number" name="roomNumber" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} />
          <Button type="button" onClick={() => addRoomMutation.mutate()}>Add room</Button>
        </section>
      </div>

      <HotelInventorySettings key={branch.id} branchId={branch.id} />

      <section className="max-w-xl space-y-3 rounded-xl border bg-white p-6">
        <h2 className="text-sm font-semibold uppercase text-slate-600">Book stay</h2>
        <Select
          label="Room"
          name="bookRoomId"
          value={bookRoomId}
          onChange={(e) => setBookRoomId(e.target.value)}
          options={[
            { value: '', label: 'Select room…' },
            ...rooms.map((r) => {
              const blocked =
                r.status === 'maintenance' ||
                r.status === 'out_of_service' ||
                r.housekeeping_status === 'maintenance'
              const suffix = r.status === 'out_of_service'
                ? 'Out of service'
                : blocked
                  ? 'Maintenance'
                  : !r.is_active
                    ? 'Inactive'
                    : null
              return {
                value: r.id,
                label: suffix ? `${r.room_number} · ${suffix}` : r.room_number,
                disabled: blocked,
              }
            }),
          ]}
        />
        <Input label="Guest name" name="guestName" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
        <Input label="Check-in" name="checkIn" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        <Input label="Check-out" name="checkOut" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        {roomsQuery.data?.error ? <ErrorState message={roomsQuery.data.error} /> : null}
        {selectedBookRoomBlocked ? (
          <p role="alert" className="text-sm text-red-700">
            The selected room is unavailable. Select another room or return this room to service.
          </p>
        ) : null}
        <Button
          type="button"
          disabled={bookMutation.isPending || selectedBookRoomBlocked}
          onClick={() => bookMutation.mutate()}
        >
          Confirm booking
        </Button>
      </section>

      {staysQuery.isLoading ? (
        <LoadingState />
      ) : staysQuery.data?.error ? (
        <ErrorState message={staysQuery.data.error} />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Check-in</th>
              <th className="px-4 py-3">Check-out</th>
              <th className="px-4 py-3">Extra beds</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment</th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {stays.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{s.guest_name}</td>
                <td className="px-4 py-3">{formatManilaDate(s.check_in)}</td>
                <td className="px-4 py-3">{formatManilaDate(s.check_out)}</td>
                <td className="px-4 py-3">{s.extra_beds ?? 0}</td>
                <td className="px-4 py-3">{s.status}</td>
                <td className="px-4 py-3">
                  <BookingPaymentCell
                    record={billingQuery.data?.get(`hotel:${s.id}`)}
                    target={{ type: 'hotel', id: s.id }}
                    onOpen={setBillingTarget}
                  />
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
      {billingQuery.error ? (
        <ErrorState
          title="Could not load payment statuses"
          message={billingQuery.error.message}
          onRetry={() => void billingQuery.refetch()}
        />
      ) : null}
      <BookingListDialog
        target={billingTarget}
        branchId={branch.id}
        onClose={() => setBillingTarget(null)}
      />
    </div>
  )
}