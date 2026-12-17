import { NavLink, Outlet } from 'react-router-dom'

import { useActiveBranch } from '@/core/hooks/useActiveBranch'
import { EmptyState, LoadingState } from '@/core/ui/PageStates'
import { posProfileForDivision } from '@/domains/pos/pos-division-config'
import { cn } from '@/lib/utils'

export function PosLayout() {
  const { branch, loading } = useActiveBranch()

  if (loading) return <LoadingState />
  if (!branch) {
    return <EmptyState title="No workspace" description="Select a branch to use POS." />
  }

  const profile = posProfileForDivision(branch.division)
  const themeAttr =
    profile.theme === 'hotel-ops'
      ? ({ 'data-hotel-ops': true } as const)
      : profile.theme
        ? ({ [`data-${profile.theme}`]: true } as Record<string, boolean>)
        : {}

  return (
    <div
      {...themeAttr}
      className={cn(
        'space-y-4',
        profile.fullBleed && '-m-[var(--content-padding)] min-h-full p-4 md:p-5 lg:p-6',
        branch.division === 'hotel' && 'bg-[var(--hotel-bg)]',
        profile.theme === 'salon-ops' && 'bg-[var(--ops-bg)]',
        profile.theme === 'reception-ops' && 'bg-[var(--ops-bg)]',
      )}
    >
      <nav
        className={cn(
          'flex gap-0.5 rounded-[10px] border p-0.5',
          branch.division === 'hotel'
            ? 'border-[var(--hotel-border)] bg-[var(--hotel-surface)]'
            : 'border-[var(--color-border)] bg-white',
        )}
        aria-label="POS sections"
      >
        <PosTab to="/internal/pos" end>
          Checkout
        </PosTab>
        <PosTab to="/internal/pos/expenses">Expenses</PosTab>
      </nav>
      <Outlet />
    </div>
  )
}

function PosTab({ to, end, children }: { to: string; end?: boolean; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex-1 rounded-[8px] px-4 py-2.5 text-center text-sm font-semibold transition-colors',
          isActive
            ? 'bg-[var(--hotel-primary,var(--color-primary))] text-white shadow-sm'
            : 'text-[var(--hotel-text-muted,var(--color-text-muted))] hover:text-[var(--hotel-text,var(--color-text))]',
        )
      }
    >
      {children}
    </NavLink>
  )
}