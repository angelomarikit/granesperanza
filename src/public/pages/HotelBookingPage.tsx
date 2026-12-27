import { HotelBookingForm } from '@/public/booking/forms/HotelBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function HotelBookingPage() {
  return (
    <PublicFormShell
      title="Hotel reservation"
      description="Choose a room type and your dates. Individual room numbers are assigned automatically."
    >
      <HotelBookingForm />
    </PublicFormShell>
  )
}