import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'

import { manilaDateKey } from '@/core/calendar/utils'
import { fetchAllocationBoard } from '@/core/data/hotel-allocation'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { getSupabase } from '@/core/supabase/client'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { RoomBoardToolbar } from '@/domains/hotel/components/RoomBoardToolbar'
import { HotelBookingRequests } from '@/domains/hotel/components/HotelBookingRequests'
import { RoomManagementPanel } from '@/domains/hotel/components/RoomManagementPanel'
import { RoomOperationsHeader } from '@/domains/hotel/components/RoomOperationsHeader'
import { RoomTile } from '@/domains/hotel/components/RoomTile'
import type {
  AllocationRoom,
  RoomDisplayStatus,
} from '@/domains/hotel/hotel-allocation-types'

export function HotelRoomAllocationPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const queryClient = useQueryClient()
  const [onDate, setOnDate] = useState(() => manilaDateKey(new Date()))
  const [statusFilter, setStatusFilter] = useState<RoomDisplayStatus | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<AllocationRoom | null>(null)

  const boardQuery = useQuery({
    queryKey: ['hotel-allocation', branch?.id, onDate],
    queryFn: () => fetchAllocationBoard(branch!.id, onDate),
    enabled: Boolean(branch?.id),
  })

  const board = boardQuery.data?.data

  const [previousBoardRooms, setPreviousBoardRooms] = useState(board?.rooms)
  if (previousBoardRooms !== board?.rooms) {
    setPreviousBoardRooms(board?.rooms)
    if (selected && board?.rooms) {
      const fresh = board.rooms.find((r) => r.room_id === selected.room_id)
      if (fresh) setSelected(fresh)
    }
  }

  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase || !branch?.id) return

    const channel = supabase
      .channel(`hotel-board-${branch.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hotel_stays', filter: `branch_id=eq.${branch.id}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch.id] })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hotel_rooms', filter: `branch_id=eq.${branch.id}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch.id] })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [branch?.id, queryClient])

  const roomTypes = useMemo(() => {
    const names = new Set([
      ...(board?.room_types ?? []),
      ...(board?.rooms ?? []).map((r) => r.room_type_name),
    ])
    return ['all', ...names]
  }, [board?.rooms, board?.room_types])

  const filtered = useMemo(() => {
    let list = board?.rooms ?? []
    if (statusFilter !== 'all') list = list.filter((r) => r.display_status === statusFilter)
    if (typeFilter !== 'all') list = list.filter((r) => r.room_type_name === typeFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (r) =>
          r.room_number.toLowerCase().includes(q) ||
          (r.guest_name ?? '').toLowerCase().includes(q),
      )
    }
    return list
  }, [board?.rooms, search, statusFilter, typeFilter])

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'hotel') {
    return <EmptyState title="Hotel workspace required" description="Switch to Hotel Main." />
  }

  return (
    <div
      data-hotel-ops
      className="-m-[var(--content-padding)] min-h-full space-y-4 p-4 md:space-y-5 md:p-5 lg:p-6"
    >
      <HotelBookingRequests branchId={branch.id} />

      {boardQuery.isLoading && !board ? <LoadingState /> : null}
      {boardQuery.data?.error ? <ErrorState message={boardQuery.data.error} /> : null}

      {board ? (
        <>
          <RoomOperationsHeader onDate={onDate} stats={board.stats} />

          <RoomBoardToolbar
            totalRooms={board.stats.total_rooms}
            onDate={onDate}
            onDateChange={setOnDate}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            roomTypes={roomTypes}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
          />

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <section className="min-w-0 flex-1" aria-label="Room board">
              {filtered.length === 0 ? (
                <EmptyState
                  title="No rooms match"
                  description="Adjust filters or search to see rooms on the board."
                />
              ) : (
                <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(135px,1fr))]">
                  {filtered.map((room) => (
                    <RoomTile
                      key={room.room_id}
                      room={room}
                      selected={selected?.room_id === room.room_id}
                      onClick={() => setSelected(room)}
                    />
                  ))}
                </div>
              )}
            </section>

            <RoomManagementPanel
              room={selected}
              branchId={branch.id}
              onClose={() => setSelected(null)}
              onUpdated={() => {
                void queryClient.invalidateQueries({ queryKey: ['hotel-allocation', branch.id] })
                void queryClient.invalidateQueries({ queryKey: ['hotel-folio'] })
                void queryClient.invalidateQueries({ queryKey: ['hotel-stays', branch.id] })
                void queryClient.invalidateQueries({ queryKey: ['hotel-rooms', branch.id] })
                void queryClient.invalidateQueries({ queryKey: ['public-hotel-avail'] })
              }}
            />
          </div>
        </>
      ) : null}
    </div>
  )
}