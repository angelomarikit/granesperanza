import type { BookingJourney } from '@/public/booking/booking-journeys'

export const experienceRoutes = {
  salon: {
    path: '/salon-wellness',
    journey: 'salon' as BookingJourney['id'],
    navLabel: 'Salon & Wellness',
  },
  reception: {
    path: '/reception-events',
    journey: 'reception' as BookingJourney['id'],
    navLabel: 'Reception & Events',
  },
  hotel: {
    path: '/boutique-hotel',
    journey: 'hotel' as BookingJourney['id'],
    navLabel: 'Boutique Hotel',
  },
} as const

export type ExperienceSlug = keyof typeof experienceRoutes