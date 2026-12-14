import { HotelBookingForm } from '@/public/booking/forms/HotelBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function HotelBookingPage() {
  return (
    <PublicFormShell
      title="Hotel reservation"
      description="Check availability by date, then book a room type. Individual room numbers are assigned automatically."
    >
      <HotelBookingForm />
    </PublicFormShell>
  )
}