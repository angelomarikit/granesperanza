import type { ComponentProps } from 'react'

import { Button } from '@/core/ui/Button'
import type { BookingJourney } from '@/public/booking/booking-journeys'
import { useBookingChooser } from '@/public/booking/BookingChooserContext'

type Props = Omit<ComponentProps<typeof Button>, 'type' | 'onClick'> & {
  journey: BookingJourney['id']
}

export function BookJourneyButton({ journey, children, ...props }: Props) {
  const { openBookingChooser } = useBookingChooser()

  return (
    <Button type="button" {...props} onClick={() => openBookingChooser(journey)}>
      {children}
    </Button>
  )
}