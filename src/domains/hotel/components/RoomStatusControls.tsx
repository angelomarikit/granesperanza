import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useAuth } from '@/core/auth/AuthProvider'
import { manilaDateKey } from '@/core/calendar/utils'
import {
  fetchCanManageHotelRoomStatus,
  fetchHotelRoomReservations,
  setHotelRoomStatus,
  type HotelRoomStatusChange,
} from '@/core/data/hotel-allocation'
import { useToast } from '@/core/ui/Toast'
import { isRoomOutOfService, type AllocationRoom } from '@/domains/hotel/hotel-allocation-types'
import { cn } from '@/lib/utils'

const buttonClass =
  'w-full rounded-[8px] border px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hotel-primary)] disabled:cursor-not-allowed disabled:opacity-50'
const secondaryClass =
  'border-[var(--hotel-border)] bg-[var(--hotel-surface)] text-[var(--hotel-text)] hover:border-[var(--hotel-primary)]'

export function RoomStatusControls({
  room,
  branchId,
  disabled = false,
}: {
  room: AllocationRoom
  branchId: string
  disabled?: boolean
}) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { push } = useToast()
  const today = manilaDateKey(new Date())
  const blocked = isRoomOutOfService(room)
  const occupied = room.physical_status === 'occupied' || room.stay_status === 'checked_in'

  const permission = useQuery({
    queryKey: ['hotel-room-status-permission', branchId, user?.id],
    queryFn: () => fetchCanManageHotelRoomStatus(branchId, user!.id),
    enabled: Boolean(user),
  })

  const reservations = useQuery({
    queryKey: ['hotel-stays', branchId, 'room-reservations', room.room_id, today],
    queryFn: () => fetchHotelRoomReservations(room.room_id, branchId, today),
    enabled: permission.data === true && (!occupied || blocked),
  })

  const mutation = useMutation({
    mutationFn: async (status: HotelRoomStatusChange) => {
      const { error } = await setHotelRoomStatus(room.room_id, branchId, status)
      if (error) throw new Error(error)
      return status
    },
    onSuccess: async (status) => {
      push(
        status === 'available'
          ? `Room ${room.room_number} returned to service`
          : status === 'maintenance'
            ? `Room ${room.room_number} set to maintenance`
            : `Room ${room.room_number} set to out of service`,
        'success',
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['hotel-rooms', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['hotel-stays', branchId] }),
        queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] }),
      ])
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branchId] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-stays', branchId] })
    },
  })

  const busy = disabled || mutation.isPending
  const existing = reservations.data ?? []

  return (
    <section
      aria-label={`Room ${room.room_number} status`}
      className="space-y-2 border-t border-[var(--hotel-border)] pt-4"
    >
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--hotel-text-muted)]">
        Room status
      </h3>
      <p className="text-xs leading-relaxed text-[var(--hotel-text-muted)]">
        {blocked
          ? `This room is ${room.physical_status === 'out_of_service' ? 'out of service' : 'under maintenance'}. New bookings and check-ins are blocked until it returns to service.`
          : occupied
            ? 'Check out the guest before setting this room to maintenance or out of service.'
            : 'Maintenance and out of service block new bookings until the room returns to service.'}
      </p>

      {permission.isLoading ? (
        <p className="text-xs text-[var(--hotel-text-muted)]" role="status">Checking permissions…</p>
      ) : permission.error ? (
        <div className="space-y-2">
          <p role="alert" className="text-xs text-red-700">
            Could not check room status permissions: {permission.error.message}
          </p>
          <button type="button" className={cn(buttonClass, secondaryClass)} onClick={() => void permission.refetch()}>
            Retry
          </button>
        </div>
      ) : !permission.data ? (
        <p className="text-xs text-[var(--hotel-text-muted)]">
          You do not have permission to change room status in this branch.
        </p>
      ) : (
        <>
          {reservations.isLoading ? (
            <p className="text-xs text-[var(--hotel-text-muted)]" role="status">Checking existing reservations…</p>
          ) : null}
          {reservations.error ? (
            <p role="alert" className="text-xs text-red-700">
              Could not load existing reservations: {reservations.error.message}
            </p>
          ) : null}
          {existing.length > 0 ? (
            <div className="rounded-[8px] border border-[var(--hotel-border)] bg-[var(--hotel-bg)] p-3 text-xs text-[var(--hotel-text)]">
              <p className="font-semibold">Existing reservations are retained.</p>
              <p className="mt-1">Return the room to service before these guests check in, or cancel the reservations.</p>
              <ul className="mt-2 space-y-1">
                {existing.slice(0, 5).map((stay) => (
                  <li key={stay.id} className="hotel-tabular">
                    {stay.booking_ref ? `${stay.booking_ref} · ` : ''}
                    {stay.check_in} to {stay.check_out}
                  </li>
                ))}
              </ul>
              {existing.length > 5 ? <p className="mt-1">More reservations are listed in Rooms &amp; stays.</p> : null}
            </div>
          ) : null}

          {mutation.error ? (
            <p role="alert" className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {mutation.error.message}
            </p>
          ) : null}
          {mutation.isPending ? (
            <p role="status" className="text-xs text-[var(--hotel-text-muted)]">Updating room status…</p>
          ) : null}

          {blocked ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => mutation.mutate('available')}
              className={cn(buttonClass, 'border-transparent bg-[var(--hotel-primary)] text-white hover:bg-[var(--hotel-primary-mid)]')}
            >
              Return to service
            </button>
          ) : null}
          {room.physical_status !== 'maintenance' ? (
            <button
              type="button"
              disabled={busy || occupied}
              onClick={() => mutation.mutate('maintenance')}
              className={cn(buttonClass, secondaryClass)}
            >
              Set to maintenance
            </button>
          ) : null}
          {room.physical_status !== 'out_of_service' ? (
            <button
              type="button"
              disabled={busy || occupied}
              onClick={() => mutation.mutate('out_of_service')}
              className={cn(buttonClass, secondaryClass)}
            >
              Set to out of service
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
