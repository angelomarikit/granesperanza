import { ArrowLeft, CheckCircle2, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { BrandLogo } from '@/core/brand/BrandLogo'
import { Button } from '@/core/ui/Button'
import { bookingJourneys, type BookingJourney } from '@/public/booking/booking-journeys'
import { useBookingChooser } from '@/public/booking/BookingChooserContext'
import { HotelBookingForm } from '@/public/booking/forms/HotelBookingForm'
import { ReceptionBookingForm } from '@/public/booking/forms/ReceptionBookingForm'
import { SalonBookingForm } from '@/public/booking/forms/SalonBookingForm'
import { cn } from '@/lib/utils'

type Step = 'pick' | 'form' | 'done'

const successCopy: Record<BookingJourney['id'], { title: string; body: string }> = {
  salon: {
    title: 'Appointment requested',
    body: 'Your request is in our schedule. We will see you at the branch you selected.',
  },
  reception: {
    title: 'Inquiry received',
    body: 'Our events team will review your date and guest count, then contact you with a quotation.',
  },
  hotel: {
    title: 'Reservation submitted',
    body: 'Your stay is held for the selected dates if rooms were still available when you submitted.',
  },
}

function StepRail({ step }: { step: Step }) {
  const active = step === 'pick' ? 0 : step === 'form' ? 1 : 2
  return (
    <div className="mt-4 flex items-center gap-2" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn(
            'h-0.5 flex-1 rounded-full transition-colors duration-300',
            i <= active ? 'bg-[var(--color-champagne)]' : 'bg-white/15',
          )}
        />
      ))}
    </div>
  )
}

function JourneyPickCard({
  item,
  onPick,
}: {
  item: BookingJourney
  onPick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        className="group relative flex w-full items-stretch gap-0 overflow-hidden rounded-[6px] border border-[#E4E2DD] bg-[var(--color-white)] text-left shadow-[0_2px_12px_-4px_rgba(41,36,31,0.12)] transition-all duration-300 hover:border-[#B69B72]/45 hover:shadow-[0_16px_40px_-12px_rgba(41,36,31,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-champagne)] focus-visible:ring-offset-2"
      >
        <span
          className="w-1 shrink-0 bg-[var(--color-champagne)] opacity-80 transition-opacity group-hover:opacity-100"
          aria-hidden
        />
        <span className="flex flex-1 items-center gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F7F6F2] to-[var(--color-white)] text-[var(--color-champagne)] ring-1 ring-[#E4E2DD] ring-inset transition group-hover:ring-[#B69B72]/40">
            <item.Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[1.05rem] font-semibold leading-snug text-[var(--color-espresso)] sm:text-lg">
              {item.title}
            </span>
            <span className="mt-1 block text-sm leading-relaxed text-[var(--public-text-muted)]">
              {item.description}
            </span>
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E4E2DD] bg-[#F7F6F2] text-[var(--color-champagne)] transition group-hover:border-[#B69B72]/35 group-hover:bg-[var(--color-champagne)] group-hover:text-[var(--color-espresso)]">
            <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
          </span>
        </span>
      </button>
    </li>
  )
}

export function BookingChooserModal() {
  const { open, closeBookingChooser, preselectedJourney } = useBookingChooser()
  const ref = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<Step>('pick')
  const [journey, setJourney] = useState<BookingJourney | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const [previousChooser, setPreviousChooser] = useState<{
    open: typeof open
    preselectedJourney: typeof preselectedJourney
  } | null>(null)

  if (
    !previousChooser ||
    previousChooser.open !== open ||
    previousChooser.preselectedJourney !== preselectedJourney
  ) {
    setPreviousChooser({ open, preselectedJourney })
    if (!open) {
      setStep('pick')
      setJourney(null)
    } else if (preselectedJourney) {
      const match = bookingJourneys.find((j) => j.id === preselectedJourney)
      if (match) {
        setJourney(match)
        setStep('form')
      }
    }
  }

  function pick(next: BookingJourney) {
    setJourney(next)
    setStep('form')
  }

  function goBack() {
    setStep('pick')
    setJourney(null)
  }

  function handleSuccess() {
    setStep('done')
  }

  const wide = step === 'form' || step === 'done'

  const headerChrome = (
    <>
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B69B72]/14 via-transparent to-[#1a1612]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#B69B72]/80 to-transparent"
        aria-hidden
      />
    </>
  )

  const iconButton =
    'rounded-[6px] p-2 text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-champagne)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#29241f]'

  return (
    <dialog
      ref={ref}
      className={cn(
        'public-booking-dialog overflow-hidden p-0',
        wide && 'public-booking-dialog--wide',
      )}
      onClose={closeBookingChooser}
      aria-labelledby="booking-chooser-title"
    >
      <div className="relative overflow-hidden bg-[#29241f] px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
        {headerChrome}
        <div className="relative flex items-start gap-3">
          {step === 'form' ? (
            <button type="button" onClick={goBack} className={cn(iconButton, 'mt-0.5')} aria-label="Back to services">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <BrandLogo unlinked size="icon" className="mt-0.5 shrink-0 brightness-110" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B69B72]">
              {step === 'pick' ? 'Reserve' : step === 'form' ? 'Your details' : 'Thank you'}
            </p>
            <h2
              id="booking-chooser-title"
              className="mt-2 font-display text-[1.35rem] font-semibold leading-tight text-white sm:text-2xl"
            >
              {step === 'pick' && 'Book your experience'}
              {step === 'form' && journey?.title}
              {step === 'done' && journey && successCopy[journey.id].title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/72">
              {step === 'pick' &&
                'Three ways to enjoy Gran Esperanza — choose a path and stay in this window.'}
              {step === 'form' && journey?.description}
              {step === 'done' && journey && successCopy[journey.id].body}
            </p>
            <StepRail step={step} />
          </div>
          <button type="button" onClick={closeBookingChooser} className={iconButton} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className={cn(
          'public-booking-dialog__body max-h-[min(58dvh,520px)] overflow-y-auto bg-[#F7F6F2] px-5 py-5 sm:px-6 sm:py-6',
          step === 'pick' && 'public-booking-dialog__body--pick',
        )}
      >
        {step === 'pick' ? (
          <ul className="space-y-3">
            {bookingJourneys.map((item) => (
              <JourneyPickCard key={item.id} item={item} onPick={() => pick(item)} />
            ))}
          </ul>
        ) : null}

        {step === 'form' && journey?.id === 'salon' ? (
          <div className="rounded-[6px] border border-[#E4E2DD] bg-white p-4 shadow-sm sm:p-5">
            <SalonBookingForm onSuccess={handleSuccess} />
          </div>
        ) : null}
        {step === 'form' && journey?.id === 'reception' ? (
          <div className="rounded-[6px] border border-[#E4E2DD] bg-white p-4 shadow-sm sm:p-5">
            <ReceptionBookingForm onSuccess={handleSuccess} />
          </div>
        ) : null}
        {step === 'form' && journey?.id === 'hotel' ? (
          <div className="rounded-[6px] border border-[#E4E2DD] bg-white p-4 shadow-sm sm:p-5">
            <HotelBookingForm onSuccess={handleSuccess} />
          </div>
        ) : null}

        {step === 'done' ? (
          <div className="flex flex-col items-center rounded-[6px] border border-[#E4E2DD] bg-white px-6 py-10 text-center shadow-sm">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-champagne)]/20 ring-1 ring-[#B69B72]/35">
              <CheckCircle2 className="h-9 w-9 text-[var(--color-champagne)]" strokeWidth={1.5} aria-hidden />
            </span>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-[var(--public-text-muted)]">
              You can close this window or book another experience anytime.
            </p>
            <Button type="button" className="mt-8 w-full sm:w-auto" onClick={closeBookingChooser}>
              Done
            </Button>
          </div>
        ) : null}
      </div>

      {step === 'pick' ? (
        <div className="border-t border-[#E4E2DD] bg-[#F7F6F2] px-5 py-4 text-center sm:px-6">
          <button
            type="button"
            onClick={closeBookingChooser}
            className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--public-text-muted)] transition hover:text-[var(--color-espresso)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-champagne)] focus-visible:ring-offset-2"
          >
            Not ready yet
          </button>
        </div>
      ) : null}
    </dialog>
  )
}