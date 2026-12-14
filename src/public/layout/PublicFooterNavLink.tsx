import { Link } from 'react-router-dom'

import type { PublicNavItem } from '@/public/layout/public-nav'

export function PublicFooterNavLink({ item }: { item: PublicNavItem }) {
  return (
    <Link
      to={item.href}
      className="text-xs font-semibold uppercase tracking-[0.14em] hover:text-white"
    >
      {item.label}
    </Link>
  )
}