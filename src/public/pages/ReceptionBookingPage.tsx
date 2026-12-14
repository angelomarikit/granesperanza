import { ReceptionBookingForm } from '@/public/booking/forms/ReceptionBookingForm'
import { PublicFormShell } from '@/public/components/PublicFormShell'

export function ReceptionBookingPage() {
  return (
    <PublicFormShell
      title="Reception & events"
      description="Tell us about your event. We will follow up with a quotation — inquiries are not confirmed bookings."
    >
      <ReceptionBookingForm />
    </PublicFormShell>
  )
}