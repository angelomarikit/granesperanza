import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { Button } from '@/core/ui/Button'
import { Input } from '@/core/ui/Input'
import { CustomerNoteField } from '@/public/booking/forms/CustomerNoteField'
import { Select } from '@/core/ui/Select'
import { bookSalonAppointment, fetchPublicServices } from '@/public/data/publicBooking'
const SALON_BRANCHES = [
  { code: 'salon_main', label: 'Salon Main (Gran Esperanza)' },
  { code: 'salon_sm', label: 'Salon SM' },
] as const

export function SalonBookingForm({ onSuccess }: { onSuccess?: () => void }) {
  const queryClient = useQueryClient()
  const [done, setDone] = useState(false)
  const [branchCode, setBranchCode] = useState('salon_main')
  const [serviceId, setServiceId] = useState('')
  const [startLocal, setStartLocal] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  const servicesQuery = useQuery({
    queryKey: ['public-services', branchCode],
    queryFn: () => fetchPublicServices(branchCode),
  })

  const services = servicesQuery.data?.data ?? []
  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId),
    [services, serviceId],
  )

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!fullName.trim() || !email.trim() || !serviceId || !startLocal) {
        throw new Error('Please complete all required fields.')
      }
      const result = await bookSalonAppointment({
        branchCode,
        serviceId,
        startAtIso: new Date(startLocal).toISOString(),
        fullName,
        email,
        phone: phone || undefined,
        customerNote: customerNote.trim() || undefined,
      })
      if (result.error) throw new Error(result.error)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['appointments'] })
      if (onSuccess) onSuccess()
      else setDone(true)
    },
  })

  if (done && !onSuccess) {
    return (
      <p className="text-sm leading-relaxed text-[var(--public-text-muted)]">
        Your appointment is confirmed if no error was shown. Our team will see you at the selected
        branch.
      </p>
    )
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        bookMutation.mutate()
      }}
    >
      <Select
        label="Branch"
        name="branch"
        value={branchCode}
        onChange={(e) => {
          setBranchCode(e.target.value)
          setServiceId('')
        }}
        options={SALON_BRANCHES.map((b) => ({ value: b.code, label: b.label }))}
      />
      <Select
        label="Service"
        name="service"
        value={serviceId}
        onChange={(e) => setServiceId(e.target.value)}
        options={[
          { value: '', label: servicesQuery.isLoading ? 'Loading…' : 'Select service…' },
          ...services.map((s) => ({
            value: s.id,
            label: `${s.name} · ${s.duration_minutes} min`,
          })),
        ]}
      />
      <Input
        label="Date & time"
        name="start"
        type="datetime-local"
        value={startLocal}
        onChange={(e) => setStartLocal(e.target.value)}
        required
      />
      <Input
        label="Your name"
        name="fullName"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
      />
      <Input
        label="Email"
        name="email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <Input label="Phone" name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <CustomerNoteField value={customerNote} onChange={setCustomerNote} />
      {selectedService ? (
        <p className="text-xs text-[var(--public-text-muted)]">
          Duration: {selectedService.duration_minutes} minutes.
        </p>
      ) : null}
      {bookMutation.error ? (
        <p className="text-sm text-red-600" role="alert">
          {(bookMutation.error as Error).message}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={bookMutation.isPending}>
        {bookMutation.isPending ? 'Booking…' : 'Confirm appointment'}
      </Button>
    </form>
  )
}