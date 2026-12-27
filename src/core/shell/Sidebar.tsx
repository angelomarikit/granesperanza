import { ChevronLeft, ChevronRight } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { useCapabilities } from '@/core/hooks/useCapabilities'
import { useSidebarCollapsed } from '@/core/hooks/useSidebarCollapsed'
import { useWorkspace } from '@/core/scope/WorkspaceProvider'
import { canSeeNavPath } from '@/core/shell/nav-capabilities'
import { NAV_ICONS } from '@/core/shell/nav-icons'
import { getBranchNavItems, type NavItem } from '@/core/shell/nav-config'
import { BrandLogo } from '@/core/brand/BrandLogo'
import { divisionLabel } from '@/lib/division-label'
import { cn } from '@/lib/utils'

export function Sidebar({
  className,
  onNavigate,
}: {
  className?: string
  onNavigate?: () => void
}) {
  const { activeBranch } = useWorkspace()
  const { has, canOwnerConsolidated } = useCapabilities()
  const { collapsed, toggle } = useSidebarCollapsed()
  const division = activeBranch?.division ?? 'salon_clinic'

  const items = getBranchNavItems(division).filter((item) => {
    if (item.path === '/internal/design-reference') return false
    return canSeeNavPath(item.path, has)
  })

  const extraItems: NavItem[] = canOwnerConsolidated
    ? [{ label: 'Owner overview', path: '/internal/reports/owner' }]
    : []

  const navItems = [...items, ...extraItems]

  const isDrawer = Boolean(onNavigate)
  const showLabels = isDrawer || !collapsed
  const width = isDrawer
    ? 'var(--sidebar-width)'
    : collapsed
      ? 'var(--sidebar-width-collapsed)'
      : 'var(--sidebar-width)'

  return (
    <aside
      style={{ width }}
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-ivory)] transition-[width] duration-200',
        className,
      )}
      aria-label="Primary"
    >
      <div className="border-b border-[var(--color-border)] px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          {showLabels ? (
            <div className="min-w-0 flex-1">
              <BrandLogo linkTo="/internal" size="sidebar" />
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                {activeBranch ? divisionLabel(activeBranch.division) : 'Staff workspace'}
              </p>
            </div>
          ) : (
            <BrandLogo linkTo="/internal" iconOnly />
          )}
          <button
            type="button"
            onClick={toggle}
            className="hidden rounded-[8px] border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-ivory)] md:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = NAV_ICONS[item.path] ?? NAV_ICONS['/internal']
          return item.disabled ? (
            <span
              key={item.path}
              className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm text-slate-400"
              aria-disabled
            >
              <Icon className="h-5 w-5 shrink-0" />
              {showLabels ? item.label : null}
            </span>
          ) : (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/internal' || item.path === '/internal/pos'}
              title={!showLabels ? (item.hint ? `${item.label} — ${item.hint}` : item.label) : undefined}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)] shadow-sm'
                    : 'text-[var(--color-espresso)] hover:bg-[var(--hotel-gold-light,var(--color-ivory))]',
                  !showLabels && 'justify-center px-2',
                )
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              {showLabels ? (
                item.hint ? (
                  <span className="min-w-0">
                    <span className="block">{item.label}</span>
                    <span className="block text-xs font-normal">{item.hint}</span>
                  </span>
                ) : (
                  <span>{item.label}</span>
                )
              ) : null}
            </NavLink>
          )
        })}
      </nav>
    </aside>
  )
}