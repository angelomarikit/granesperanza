import type { BusinessDivision } from '@/types/domain'

const labels: Record<BusinessDivision, string> = {
  salon_clinic: 'Salon & Clinic',
  reception_events: 'Reception & Events',
  hotel: 'Boutique Hotel',
}

export function divisionLabel(division: BusinessDivision): string {
  return labels[division]
}