import { beforeEach, describe, expect, it, vi } from 'vitest'

import { setHotelRoomStatus } from '@/core/data/hotel-allocation'
import { getSupabase } from '@/core/supabase/client'
import { isRoomOutOfService, roomTileBand } from '@/domains/hotel/hotel-allocation-types'

vi.mock('@/core/supabase/client', () => ({ getSupabase: vi.fn() }))

const rpc = vi.fn()

describe('hotel room status', () => {
  beforeEach(() => {
    rpc.mockReset()
    vi.mocked(getSupabase).mockReturnValue({ rpc } as unknown as ReturnType<typeof getSupabase>)
  })

  it.each(['maintenance', 'out_of_service', 'available'] as const)(
    'sends %s with the active branch',
    async (status) => {
      rpc.mockResolvedValue({ error: null })
      await expect(setHotelRoomStatus('room', 'branch', status)).resolves.toEqual({ error: null })
      expect(rpc).toHaveBeenCalledWith('hotel_set_room_status', {
        p_room_id: 'room',
        p_status: status,
        p_branch_id: 'branch',
      })
    },
  )

  it('returns server errors and missing configuration', async () => {
    rpc.mockResolvedValue({ error: { message: 'room not found or access denied' } })
    await expect(setHotelRoomStatus('room', 'branch', 'maintenance')).resolves.toEqual({
      error: 'room not found or access denied',
    })
    vi.mocked(getSupabase).mockReturnValue(null)
    await expect(setHotelRoomStatus('room', 'branch', 'maintenance')).resolves.toEqual({
      error: 'Supabase is not configured.',
    })
  })

  it('identifies blocked rooms and labels out-of-service rooms', () => {
    expect(isRoomOutOfService({ physical_status: 'available', housekeeping_status: 'maintenance' })).toBe(true)
    expect(isRoomOutOfService({ physical_status: 'out_of_service', housekeeping_status: 'ready' })).toBe(true)
    expect(isRoomOutOfService({ physical_status: 'available', housekeeping_status: 'ready' })).toBe(false)
    expect(roomTileBand({ display_status: 'maintenance', physical_status: 'out_of_service' }).label).toBe('Out of service')
    expect(roomTileBand({ display_status: 'maintenance', physical_status: 'maintenance' }).label).toBe('Maintenance')
  })
})
