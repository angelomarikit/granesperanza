import { HotelBookingForm } from '@/public/booking/forms/HotelBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function HotelBookingPage() {
  return (
    <PublicFormShell
      title="Hotel reservation"
      description="Choose a room type and your dates. Our customer service team will contact you to confirm your stay and assign a room."
    >
      <HotelBookingForm />
    </PublicFormShell>
  )
}