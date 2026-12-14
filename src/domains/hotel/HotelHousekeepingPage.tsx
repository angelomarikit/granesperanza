import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { fetchHousekeeping, fetchHotelRooms, updateHousekeepingTask } from '@/core/data/hotel'
import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { PageHeader } from '@/core/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { useToast } from '@/core/ui/Toast'

export function HotelHousekeepingPage() {
  const { branch, loading: branchLoading } = useActiveBranch()
  const { push } = useToast()
  const queryClient = useQueryClient()

  const tasksQuery = useQuery({
    queryKey: ['housekeeping', branch?.id],
    queryFn: () => fetchHousekeeping(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const roomsQuery = useQuery({
    queryKey: ['hotel-rooms', branch?.id],
    queryFn: () => fetchHotelRooms(branch!.id),
    enabled: Boolean(branch?.id),
  })

  const updateMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await updateHousekeepingTask(taskId, 'done')
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Task marked done', 'success')
      void queryClient.invalidateQueries({ queryKey: ['housekeeping', branch?.id] })
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (branchLoading) return <LoadingState />
  if (!branch || branch.division !== 'hotel') {
    return <EmptyState title="Hotel workspace required" description="Switch to Hotel Main." />
  }

  const roomMap = new Map<string, string>(
    (roomsQuery.data?.data ?? []).map((r) => [r.id, r.room_number] as const),
  )
  const tasks = tasksQuery.data?.data ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Housekeeping"
        description="Tasks are branch-scoped. Add tasks via SQL seed or a future check-out workflow."
      />
      {tasksQuery.isLoading ? (
        <LoadingState />
      ) : tasksQuery.data?.error ? (
        <ErrorState message={tasksQuery.data.error} />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks" description="No housekeeping tasks for this branch yet." />
      ) : (
        <DataTable>
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </DataTableHead>
          <DataTableBody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">{roomMap.get(t.room_id) ?? t.room_id}</td>
                <td className="px-4 py-3">{t.status}</td>
                <td className="px-4 py-3">
                  {t.status !== 'done' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => updateMutation.mutate(t.id)}
                    >
                      Mark done
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </DataTableBody>
        </DataTable>
      )}
    </div>
  )
}