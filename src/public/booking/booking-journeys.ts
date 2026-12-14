import type { LucideIcon } from 'lucide-react'
import { Building2, PartyPopper, Sparkles } from 'lucide-react'

import { experienceRoutes } from '@/public/experiences/experience-routes'

export type BookingJourney = {
  id: 'salon' | 'reception' | 'hotel'
  title: string
  description: string
  /** Booking form (direct URL). */
  href: string
  /** Informational business page. */
  infoHref: string
  Icon: LucideIcon
}

export const bookingJourneys: BookingJourney[] = [
  {
    id: 'salon',
    title: 'Salon & Wellness',
    description: 'Appointments at our Main or SM branch',
    href: '/book/salon',
    infoHref: experienceRoutes.salon.path,
    Icon: Sparkles,
  },
  {
    id: 'reception',
    title: 'Reception & Events',
    description: 'Inquiries for dates, guests, and venue needs',
    href: '/book/reception',
    infoHref: experienceRoutes.reception.path,
    Icon: PartyPopper,
  },
  {
    id: 'hotel',
    title: 'Boutique Hotel',
    description: 'Check availability and reserve your stay',
    href: '/book/hotel',
    infoHref: experienceRoutes.hotel.path,
    Icon: Building2,
  },
]