import { SalonBookingForm } from '@/public/booking/forms/SalonBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function SalonBookingPage() {
  return (
    <PublicFormShell
      title="Salon, spa & clinic"
      description="Choose branch, service, therapist, and time. Availability is validated when you submit."
    >
      <SalonBookingForm />
    </PublicFormShell>
  )
}