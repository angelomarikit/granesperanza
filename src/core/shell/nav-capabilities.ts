/** Capability required to see a nav path (server still enforces on every action). */
export const NAV_CAPABILITY_BY_PATH: Record<string, string> = {
  '/internal/catalog': 'module.catalog.manage',
  '/internal/inventory': 'module.inventory.manage',
  '/internal/customers': 'module.customers.manage',
  '/internal/calendar': 'module.calendar.manage',
  '/internal/salon/appointments': 'module.calendar.manage',
  '/internal/reception/events': 'module.calendar.manage',
  '/internal/hotel/allocation': 'module.calendar.manage',
  '/internal/hotel/stays': 'module.calendar.manage',
  '/internal/hotel/housekeeping': 'module.calendar.manage',
  '/internal/attendance': 'module.attendance.manage',
  '/internal/expenses': 'module.expenses.manage',
  '/internal/payroll': 'payroll.view',
  '/internal/reports': 'reports.branch',
}