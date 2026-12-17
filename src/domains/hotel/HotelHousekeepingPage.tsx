import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { fetchAllocationBoard, markHotelRoomReady } from '@/core/data/hotel-allocation'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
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
    mutationFn: async (roomId: string) => {
      const { error } = await markHotelRoomReady(roomId)
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Room marked clean and available', 'success')
      void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'hotel') {
    return <EmptyState title="Hotel workspace required" description="Switch to Hotel Main." />
  }

  const rooms = (boardQuery.data?.data?.rooms ?? []).filter(
    (r) => r.display_status === 'cleaning' || r.housekeeping_status !== 'ready',
  )

  return (
    <div className="space-y-8">
      <PageHeader
        title="Housekeeping"
        description="Rooms in cleaning or maintenance — mark ready to return them to allocation as available."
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
                onClick={() => readyMutation.mutate(room.room_id)}
              >
                Mark clean &amp; ready
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}