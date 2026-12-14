import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { BookingJourney } from '@/public/booking/booking-journeys'

type BookingChooserContextValue = {
  open: boolean
  preselectedJourney: BookingJourney['id'] | null
  openBookingChooser: (journey?: BookingJourney['id']) => void
  closeBookingChooser: () => void
}

const BookingChooserContext = createContext<BookingChooserContextValue | null>(null)

export function BookingChooserProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [preselectedJourney, setPreselectedJourney] = useState<BookingJourney['id'] | null>(
    null,
  )

  const openBookingChooser = useCallback((journey?: BookingJourney['id']) => {
    setPreselectedJourney(journey ?? null)
    setOpen(true)
  }, [])

  const closeBookingChooser = useCallback(() => {
    setOpen(false)
    setPreselectedJourney(null)
  }, [])

  const value = useMemo(
    () => ({ open, preselectedJourney, openBookingChooser, closeBookingChooser }),
    [open, preselectedJourney, openBookingChooser, closeBookingChooser],
  )

  return (
    <BookingChooserContext.Provider value={value}>{children}</BookingChooserContext.Provider>
  )
}

export function useBookingChooser() {
  const ctx = useContext(BookingChooserContext)
  if (!ctx) {
    throw new Error('useBookingChooser must be used within BookingChooserProvider')
  }
  return ctx
}