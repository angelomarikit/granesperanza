import type { BusinessDivision } from '@/types/domain'

export type NavItem = {
  label: string
  path: string
  hint?: string
  disabled?: boolean
}

/** Always visible when user has any branch access. */
const core: NavItem[] = [
  { label: 'Overview', path: '/internal' },
  { label: 'POS', path: '/internal/pos' },
  { label: 'Expenses', path: '/internal/pos/expenses' },
]

/** Shared ops; sidebar filters by capability (see nav-capabilities). */
const operations: NavItem[] = [
  { label: 'Catalog', path: '/internal/catalog' },
  { label: 'Inventory', path: '/internal/inventory' },
  { label: 'Customers', path: '/internal/customers' },
  { label: 'Calendar', path: '/internal/calendar' },
  { label: 'Attendance', path: '/internal/attendance' },
  { label: 'Payroll', path: '/internal/payroll' },
  { label: 'Reports', path: '/internal/reports' },
  { label: 'Expenses (admin)', path: '/internal/expenses' },
]

const byDivision: Record<BusinessDivision, NavItem[]> = {
  salon_clinic: [
    {
      label: 'Appointments',
      path: '/internal/salon/appointments',
      hint: 'Calendar and booking form',
    },
  ],
  reception_events: [{ label: 'Event inquiries', path: '/internal/reception/events' }],
  hotel: [
    { label: 'Room allocation', path: '/internal/hotel/allocation' },
    { label: 'Rooms & stays', path: '/internal/hotel/stays' },
    { label: 'Housekeeping', path: '/internal/hotel/housekeeping' },
  ],
}

export function getBranchNavItems(division: BusinessDivision): NavItem[] {
  return [...core, ...byDivision[division], ...operations]
}