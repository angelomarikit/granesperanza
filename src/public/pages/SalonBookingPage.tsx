import { SalonBookingForm } from '@/public/booking/forms/SalonBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function SalonBookingPage() {
  return (
    <PublicFormShell
      title="Salon, spa & clinic"
      description="Choose branch, service, and time. Our team assigns your therapist when we confirm."
    >
      <SalonBookingForm />
    </PublicFormShell>
  )
}