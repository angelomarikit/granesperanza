import { NavLink } from 'react-router-dom'

import { cn } from '@/lib/utils'
import { publicMainNav } from '@/public/layout/public-nav'

export function PublicDesktopNav() {
  return (
    <nav
      className="hidden items-center gap-5 text-xs font-semibold uppercase tracking-[0.14em] lg:flex xl:gap-6"
      aria-label="Main"
    >
      {publicMainNav.map((item) => (
        <NavLink
          key={item.href}
          to={item.href}
          end={item.href === '/'}
          className={({ isActive }) =>
            cn(
              'transition-colors hover:text-[var(--color-champagne-muted)]',
              isActive ? 'text-[var(--color-espresso)]' : 'text-[var(--public-text-muted)]',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function PublicMobileNavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {publicMainNav.map((item) => (
        <li key={item.href}>
          <NavLink
            to={item.href}
            end={item.href === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'block rounded-[8px] px-3 py-2.5 text-xs font-semibold uppercase tracking-[0.14em]',
                isActive
                  ? 'bg-[var(--color-white)] text-[var(--color-espresso)]'
                  : 'text-[var(--public-text-muted)]',
              )
            }
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}