import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import {
  allocateHotelBookingRequest,
  cancelHotelBookingRequest,
  fetchHotelBookingRequests,
  fetchHotelRequestRooms,
  type HotelBookingRequest,
  type HotelRequestStatus,
} from '@/core/data/hotel-booking-requests'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { Dialog } from '@/core/ui/Dialog'
import { Input } from '@/core/ui/Input'
import { ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Pagination } from '@/core/ui/Pagination'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { useBranchCapability } from '@/domains/billing/PosPhotos'
import { formatManilaDate } from '@/lib/dates'

const pageSize = 10

export function HotelBookingRequests({ branchId }: { branchId: string }) {
  return <BranchRequests key={branchId} branchId={branchId} />
}

function BranchRequests({ branchId }: { branchId: string }) {
  const calendar = useBranchCapability(branchId, 'module.calendar.manage')
  const pos = useBranchCapability(branchId, 'module.pos.use')
  const canManage = Boolean(calendar.data)
  const canView = canManage || Boolean(pos.data)
  const [status, setStatus] = useState<HotelRequestStatus>('pending')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState<{
    request: HotelBookingRequest
    kind: 'allocate' | 'cancel'
  } | null>(null)

  const query = useQuery({
    queryKey: ['hotel-booking-requests', branchId, status, page],
    queryFn: () => fetchHotelBookingRequests(branchId, status, page, pageSize),
    enabled: canView,
    refetchInterval: 30000,
  })

  if (calendar.isLoading || pos.isLoading) return <LoadingState message="Loading hotel booking requests…" />
  if (!canView) {
    if (calendar.error || pos.error) {
      return <ErrorState message="Unable to check access to hotel booking requests." />
    }
    return null
  }

  return (
    <section aria-label="Hotel booking requests" className="space-y-4 rounded-xl border bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text)]">Hotel booking requests</h2>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            Contact customers to confirm their stay, then assign a room.
          </p>
        </div>
        <Button variant="secondary" disabled={query.isFetching} onClick={() => void query.refetch()}>
          Refresh requests
        </Button>
      </div>
      <div className="max-w-xs">
        <Select
          id={`hotel-request-status-${branchId}`}
          label="Request status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as HotelRequestStatus)
            setPage(1)
          }}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'allocated', label: 'Room assigned' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
      </div>
      {query.isLoading ? (
        <LoadingState message="Loading hotel booking requests…" />
      ) : query.error ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : query.data && query.data.items.length === 0 ? (
        <p className="text-sm text-[var(--color-text-muted)]">
          {status === 'pending' ? 'No pending hotel booking requests.' : 'No hotel booking requests with this status.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {query.data?.items.map((r) => (
            <li key={r.id} className="space-y-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="break-words font-medium text-[var(--color-text)]">{r.guest_name}</h3>
                  <p className="text-sm text-[var(--color-text)]">
                    {r.room_type_name} · {formatManilaDate(r.check_in)} – {formatManilaDate(r.check_out)}
                  </p>
                </div>
                <Badge>
                  {r.status === 'pending' ? 'Pending' : r.status === 'allocated' ? 'Room assigned' : 'Cancelled'}
                </Badge>
              </div>
              <div className="space-y-1 break-words text-sm text-[var(--color-text-muted)]">
                <p>
                  {r.guests} {r.guests === 1 ? 'guest' : 'guests'} ·{' '}
                  {r.extra_beds ? '1 extra bed requested' : 'No extra bed requested'}
                </p>
                <p className="break-all">
                  <a className="underline" href={`mailto:${r.email}`}>{r.email}</a>
                  {r.phone ? <> · <a className="underline" href={`tel:${r.phone}`}>{r.phone}</a></> : null}
                </p>
                <p className="whitespace-pre-wrap">
                  <span className="font-medium">Customer note:</span> {r.customer_note || 'No customer note.'}
                </p>
                {r.cancellation_reason ? <p>Cancellation reason: {r.cancellation_reason}</p> : null}
              </div>
              {canManage && r.status === 'pending' ? (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setAction({ request: r, kind: 'allocate' })}>Assign room</Button>
                  <Button variant="secondary" onClick={() => setAction({ request: r, kind: 'cancel' })}>
                    Cancel request
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {query.data && (query.data.total > pageSize || page > 1) ? (
        <Pagination page={page} pageSize={pageSize} total={query.data.total} onPageChange={setPage} />
      ) : null}
      {action ? (
        <RequestDialog
          request={action.request}
          kind={action.kind}
          onClose={() => setAction(null)}
        />
      ) : null}
    </section>
  )
}

function RequestDialog({
  request,
  kind,
  onClose,
}: {
  request: HotelBookingRequest
  kind: 'allocate' | 'cancel'
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [roomId, setRoomId] = useState('')
  const [reason, setReason] = useState('')
  const rooms = useQuery({
    queryKey: ['hotel-booking-requests', 'rooms', request.id],
    queryFn: () => fetchHotelRequestRooms(request.id),
    enabled: kind === 'allocate',
    staleTime: 0,
  })
  const mutation = useMutation({
    mutationFn: async () => {
      if (kind === 'allocate') {
        if (!roomId) throw new Error('Select a room.')
        await allocateHotelBookingRequest(request.id, roomId)
      } else {
        if (!reason.trim()) throw new Error('Enter a cancellation reason.')
        await cancelHotelBookingRequest(request.id, reason.trim())
      }
    },
    onSuccess: () => {
      push(kind === 'allocate' ? 'Room assigned and stay confirmed.' : 'Booking request cancelled.', 'success')
      void queryClient.invalidateQueries()
      onClose()
    },
    onError: () => {
      if (kind === 'allocate') void rooms.refetch()
    },
  })

  return (
    <Dialog
      open
      title={kind === 'allocate' ? 'Assign room to booking request' : 'Cancel booking request'}
      onClose={() => {
        if (!mutation.isPending) onClose()
      }}
      closeLabel="Close"
      busy={mutation.isPending}
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!mutation.isPending) mutation.mutate()
        }}
      >
        <p className="text-sm">
          {request.guest_name} · {request.room_type_name} · {formatManilaDate(request.check_in)} –{' '}
          {formatManilaDate(request.check_out)}
        </p>
        {kind === 'allocate' ? (
          rooms.isLoading ? (
            <LoadingState message="Loading available rooms…" />
          ) : rooms.error ? (
            <ErrorState message={rooms.error.message} onRetry={() => void rooms.refetch()} />
          ) : rooms.data && rooms.data.length > 0 ? (
            <Select
              label="Room"
              id="hotel-request-room"
              value={roomId}
              disabled={mutation.isPending}
              onChange={(e) => setRoomId(e.target.value)}
              options={[
                { value: '', label: 'Select room…' },
                ...rooms.data.map((r) => ({
                  value: r.id,
                  label: `Room ${r.room_number} · ${request.room_type_name}`,
                })),
              ]}
            />
          ) : (
            <p className="text-sm" role="status">
              No {request.room_type_name} rooms are available for these dates. The request remains pending.
            </p>
          )
        ) : (
          <Input
            label="Cancellation reason"
            id="hotel-request-cancel-reason"
            value={reason}
            maxLength={1000}
            required
            disabled={mutation.isPending}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
        {mutation.error ? <p role="alert" className="text-sm text-red-700">{mutation.error.message}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>Back</Button>
          <Button
            type="submit"
            variant={kind === 'cancel' ? 'danger' : 'primary'}
            disabled={
              mutation.isPending ||
              (kind === 'allocate'
                ? !roomId || !rooms.data?.some((r) => r.id === roomId)
                : !reason.trim())
            }
          >
            {mutation.isPending ? 'Saving…' : kind === 'allocate' ? 'Confirm and assign room' : 'Confirm cancellation'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
