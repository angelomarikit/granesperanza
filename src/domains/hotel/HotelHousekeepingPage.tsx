import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { fetchAllocationBoard, markHotelRoomReady, setHotelRoomStatus } from '@/core/data/hotel-allocation'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { isRoomOutOfService, type AllocationRoom } from '@/domains/hotel/hotel-allocation-types'
import { RoomTile } from '@/domains/hotel/components/RoomTile'
import { manilaDateKey } from '@/core/calendar/utils'
import { useToast } from '@/core/ui/Toast'

export function HotelHousekeepingPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const { push } = useToast()
  const queryClient = useQueryClient()
  const onDate = manilaDateKey(new Date())

  const boardQuery = useQuery({
    queryKey: ['hotel-allocation', branch?.id, onDate],
    queryFn: () => fetchAllocationBoard(branch!.id, onDate),
    enabled: Boolean(branch?.id),
  })

  const readyMutation = useMutation({
    mutationFn: async (room: AllocationRoom) => {
      if (!branch) throw new Error('No workspace')
      const blocked = isRoomOutOfService(room)
      const { error } = blocked
        ? await setHotelRoomStatus(room.room_id, branch.id, 'available')
        : await markHotelRoomReady(room.room_id)
      if (error) throw new Error(error)
      return { room, blocked }
    },
    onSuccess: ({ room, blocked }) => {
      push(
        blocked
          ? `Room ${room.room_number} returned to service`
          : 'Room marked clean and available',
        'success',
      )
    },
    onError: (e: Error) => push(e.message, 'danger'),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['hotel-rooms', branch?.id] })
      void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
    },
  })

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'hotel') {
    return <EmptyState title="Hotel workspace required" description="Switch to Hotel Main." />
  }

  const rooms = (boardQuery.data?.data?.rooms ?? []).filter(
    (r) => isRoomOutOfService(r) || r.display_status === 'cleaning' || r.housekeeping_status !== 'ready',
  )

  return (
    <div className="space-y-8">
      <PageHeader
        title="Housekeeping"
        description="Return rooms from maintenance to service, and mark cleaned rooms ready for allocation."
      />
      {boardQuery.isLoading ? <LoadingState /> : null}
      {boardQuery.data?.error ? <ErrorState message={boardQuery.data.error} /> : null}
      {rooms.length === 0 && !boardQuery.isLoading ? (
        <EmptyState title="All rooms ready" description="No cleaning tasks at the moment." />
      ) : (
        <div
          data-hotel-ops
          className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(135px,1fr))]"
        >
          {rooms.map((room) => (
            <div key={room.room_id} className="space-y-2">
              <RoomTile room={room} onClick={() => {}} />
              <Button
                type="button"
                variant="secondary"
                className="w-full text-xs"
                disabled={readyMutation.isPending}
                onClick={() => readyMutation.mutate(room)}
              >
                {isRoomOutOfService(room) ? 'Return to service' : 'Mark clean & ready'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}