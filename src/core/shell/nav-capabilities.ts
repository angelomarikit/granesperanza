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
  '/internal/pos/expenses': 'module.expenses.record',
  '/internal/payroll': 'payroll.view',
  '/internal/reports': 'reports.branch',
}

export function canSeeNavPath(path: string, has: (code: string) => boolean): boolean {
  if (path === '/internal/reports') {
    return (
      has('reports.branch')
      || has('reports.owner_consolidated')
      || has('reports.owner_profit')
    )
  }
  if (path === '/internal/pos/expenses') {
    return has('module.pos.use')
  }
  if (path === '/internal/expenses') {
    return has('module.expenses.manage') || has('module.expenses.record')
  }
  const cap = NAV_CAPABILITY_BY_PATH[path]
  if (cap) return has(cap)
  return true
}