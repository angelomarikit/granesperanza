import type { BusinessDivision } from '@/types/domain'

export type PosDivisionProfile = {
  /** `data-*` attribute on page root */
  theme: 'hotel-ops' | 'salon-ops' | 'reception-ops' | null
  title: string
  subtitle: string
  catalogHeading: string
  cartHeading: string
  /** Prefer charge-to-room UI when hotel stays are available */
  emphasizeRoomCharge: boolean
  /** Default payment when opening POS on this division's branch */
  defaultPayment: 'cash' | 'card' | 'transfer' | 'other' | 'room_charge'
  checkoutLabel: string
  fullBleed: boolean
}

export const POS_DIVISION_PROFILE: Record<BusinessDivision, PosDivisionProfile> = {
  hotel: {
    theme: 'hotel-ops',
    title: 'Hotel POS',
    subtitle: 'Charge checked-in guests to their folio, or complete walk-in sales with cash or card.',
    catalogHeading: 'Retail & services',
    cartHeading: 'Guest folio & payment',
    emphasizeRoomCharge: true,
    defaultPayment: 'room_charge',
    checkoutLabel: 'Post to folio',
    fullBleed: true,
  },
  salon_clinic: {
    theme: 'salon-ops',
    title: 'Salon POS',
    subtitle: 'Walk-in retail, treatments, and product sales for this branch.',
    catalogHeading: 'Services & products',
    cartHeading: 'Cart & checkout',
    emphasizeRoomCharge: false,
    defaultPayment: 'cash',
    checkoutLabel: 'Complete sale',
    fullBleed: false,
  },
  reception_events: {
    theme: 'reception-ops',
    title: 'Reception POS',
    subtitle: 'Event packages, venue add-ons, and on-site settlements.',
    catalogHeading: 'Packages & add-ons',
    cartHeading: 'Cart & settlement',
    emphasizeRoomCharge: false,
    defaultPayment: 'cash',
    checkoutLabel: 'Complete settlement',
    fullBleed: false,
  },
}

export function posProfileForDivision(division: BusinessDivision): PosDivisionProfile {
  return POS_DIVISION_PROFILE[division]
}

const EXPENSE_CATEGORIES: Record<BusinessDivision, string[]> = {
  salon_clinic: ['Supplies', 'Utilities', 'Marketing', 'Equipment', 'Staff meal', 'Other'],
  reception_events: ['Venue supplies', 'Decor', 'Catering', 'Utilities', 'Marketing', 'Other'],
  hotel: ['Housekeeping', 'Mini-bar', 'Linen', 'Maintenance', 'Utilities', 'Other'],
}

export function posExpenseCategories(division: BusinessDivision): string[] {
  return EXPENSE_CATEGORIES[division]
}