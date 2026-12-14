import type { ComponentProps } from 'react'

import { Button } from '@/core/ui/Button'
import { useBookingChooser } from '@/public/booking/BookingChooserContext'

type BookNowButtonProps = Omit<ComponentProps<typeof Button>, 'type'> & {
  type?: 'button'
}

export function BookNowButton({
  children = 'Book Now',
  onClick,
  ...props
}: BookNowButtonProps) {
  const { openBookingChooser } = useBookingChooser()

  return (
    <Button
      type="button"
      {...props}
      onClick={(event) => {
        openBookingChooser()
        onClick?.(event)
      }}
    >
      {children}
    </Button>
  )
}