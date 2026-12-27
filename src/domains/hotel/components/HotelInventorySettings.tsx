import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import {
  assignHotelRoomType,
  fetchHotelInventorySettings,
  updateHotelRoomTypeRates,
  type HotelInventoryType,
} from '@/core/data/hotel'
import { useCapabilities } from '@/core/hooks/useCapabilities'
import { Button } from '@/core/ui/Button'
import { DataTable, DataTableBody, DataTableHead } from '@/core/ui/DataTable'
import { Input } from '@/core/ui/Input'
import { EmptyState, ErrorState, LoadingState } from '@/core/ui/PageStates'
import { Select } from '@/core/ui/Select'
import { useToast } from '@/core/ui/Toast'
import { parseMajorToMinor } from '@/lib/money'

export function HotelInventorySettings({ branchId }: { branchId: string }) {
  const { has, loading } = useCapabilities()
  const canManage = has('module.catalog.manage')
  const queryClient = useQueryClient()
  const { push } = useToast()
  const [roomId, setRoomId] = useState('')
  const [typeId, setTypeId] = useState('')

  const query = useQuery({
    queryKey: ['hotel-inventory-settings', branchId],
    queryFn: () => fetchHotelInventorySettings(branchId),
    enabled: canManage,
  })

  const refresh = () => {
    for (const key of ['hotel-inventory-settings', 'room-types', 'hotel-rooms', 'hotel-allocation', 'hotel-room-type-labels']) {
      void queryClient.invalidateQueries({ queryKey: [key, branchId] })
    }
  }

  const assign = useMutation({
    mutationFn: async () => {
      if (!roomId || !typeId) throw new Error('Select a room and a room type')
      const { error } = await assignHotelRoomType(roomId, typeId)
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push('Room type assignment saved', 'success')
      refresh()
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  if (loading) return <LoadingState />
  if (!canManage) return null
  if (query.isLoading) return <LoadingState />
  if (query.error || query.data?.error) {
    return <ErrorState message={query.error?.message ?? query.data?.error ?? 'Unable to load inventory.'} />
  }

  const types = (query.data?.data?.types ?? []).filter((t) => t.is_active)
  const rooms = query.data?.data?.rooms ?? []
  const selectedRoom = rooms.find((r) => r.id === roomId)

  return (
    <section className="space-y-4" aria-labelledby="hotel-inventory-settings">
      <div>
        <h2 id="hotel-inventory-settings" className="text-sm font-semibold uppercase text-slate-600">
          Room types and rates
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Extra beds are charged once per bed for the whole stay. Rate changes apply to future charges.
        </p>
      </div>

      {types.length === 0 ? (
        <EmptyState title="No room types" description="Add a room type to configure rates and extra beds." />
      ) : (
        <DataTable className="max-md:[&_table]:block max-md:[&_thead]:hidden max-md:[&_tbody]:block">
          <DataTableHead>
            <tr>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Rooms</th>
              <th className="px-4 py-3">Nightly rate</th>
              <th className="px-4 py-3">Extra bed</th>
              <th className="px-4 py-3"><span className="sr-only">Save</span></th>
            </tr>
          </DataTableHead>
          <DataTableBody>
            {types.map((t) => (
              <RoomTypeRow
                key={`${t.id}:${t.base_rate_minor}:${t.extra_bed_allowed}:${t.extra_bed_minor}`}
                type={t}
                rooms={rooms.filter((r) => r.room_type_id === t.id && r.is_active).map((r) => r.room_number)}
                onSaved={refresh}
              />
            ))}
          </DataTableBody>
        </DataTable>
      )}

      <div className="space-y-3 rounded-xl border bg-white p-6">
        <h3 className="text-sm font-semibold">Change a room's type</h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          Existing folio charges remain unchanged. Check active reservations before reassigning a room.
        </p>
        <div className="grid items-end gap-3 md:grid-cols-3">
          <Select
            label="Room to reassign"
            name="assignRoom"
            value={roomId}
            onChange={(e) => {
              const id = e.target.value
              setRoomId(id)
              setTypeId(rooms.find((r) => r.id === id)?.room_type_id ?? '')
            }}
            options={[
              { value: '', label: 'Select room…' },
              ...rooms.map((r) => ({
                value: r.id,
                label: `${r.room_number} · ${types.find((t) => t.id === r.room_type_id)?.name ?? 'Unknown type'}${r.is_active ? '' : ' (inactive)'}`,
              })),
            ]}
          />
          <Select
            label="New room type"
            name="assignType"
            value={typeId}
            disabled={!roomId}
            onChange={(e) => setTypeId(e.target.value)}
            options={[
              { value: '', label: 'Select type…' },
              ...types.filter((t) => t.is_active).map((t) => ({ value: t.id, label: t.name })),
            ]}
          />
          <Button
            type="button"
            disabled={assign.isPending || !selectedRoom || !typeId || selectedRoom.room_type_id === typeId}
            onClick={() => assign.mutate()}
          >
            Save assignment
          </Button>
        </div>
      </div>
    </section>
  )
}

function RoomTypeRow({
  type,
  rooms,
  onSaved,
}: {
  type: HotelInventoryType
  rooms: string[]
  onSaved: () => void
}) {
  const { push } = useToast()
  const [rate, setRate] = useState(String(type.base_rate_minor / 100))
  const [bedRate, setBedRate] = useState(String(type.extra_bed_minor / 100))
  const [allowed, setAllowed] = useState(type.extra_bed_allowed)

  const save = useMutation({
    mutationFn: async () => {
      const baseRateMinor = parseMajorToMinor(rate)
      const extraBedMinor = parseMajorToMinor(bedRate)
      if (baseRateMinor == null || extraBedMinor == null) {
        throw new Error('Enter valid, non-negative rates')
      }
      const { error } = await updateHotelRoomTypeRates(type.id, {
        baseRateMinor,
        extraBedAllowed: allowed,
        extraBedMinor,
      })
      if (error) throw new Error(error)
    },
    onSuccess: () => {
      push(`${type.name} rates saved`, 'success')
      onSaved()
    },
    onError: (e: Error) => push(e.message, 'danger'),
  })

  return (
    <tr className="max-md:grid max-md:grid-cols-2 max-md:gap-1 max-md:p-2">
      <td className="px-4 py-3 align-top max-md:col-span-2 max-md:py-2">
        <p className="font-medium">{type.name}{type.is_active ? '' : ' (inactive)'}</p>
        <p className="text-xs text-[var(--color-text-muted)]">{type.max_guests} guests</p>
      </td>
      <td className="min-w-28 px-4 py-3 align-top max-md:col-span-2 max-md:py-2">
        {rooms.length > 0 ? rooms.join(', ') : 'No rooms assigned'}
      </td>
      <td className="min-w-36 px-4 py-3 align-top max-md:min-w-0 max-md:py-2">
        <Input
          label={`${type.name} rate (PHP)`}
          id={`rate-${type.id}`}
          type="number"
          min="0"
          step="0.01"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
      </td>
      <td className="min-w-44 px-4 py-3 align-top max-md:min-w-0 max-md:py-2">
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allowed}
              onChange={(e) => setAllowed(e.target.checked)}
              aria-label={`Allow extra bed for ${type.name}`}
            />
            Allow extra bed
          </label>
          <Input
            label={`${type.name} extra bed (PHP)`}
            id={`bed-rate-${type.id}`}
            type="number"
            min="0"
            step="0.01"
            value={bedRate}
            onChange={(e) => setBedRate(e.target.value)}
          />
        </div>
      </td>
      <td className="px-4 py-3 align-top max-md:col-span-2 max-md:py-2">
        <Button
          type="button"
          variant="secondary"
          disabled={save.isPending}
          onClick={() => save.mutate()}
          aria-label={`Save ${type.name} rates`}
        >
          Save
        </Button>
      </td>
    </tr>
  )
}
