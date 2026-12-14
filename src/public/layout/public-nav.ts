import { experienceRoutes } from '@/public/experiences/experience-routes'

export type PublicNavLink = {
  type: 'link'
  label: string
  href: string
}

export type PublicNavItem = PublicNavLink

export const publicMainNav: PublicNavItem[] = [
  { type: 'link', label: 'Home', href: '/' },
  { type: 'link', label: 'About Us', href: '/about' },
  { type: 'link', label: experienceRoutes.salon.navLabel, href: experienceRoutes.salon.path },
  {
    type: 'link',
    label: experienceRoutes.reception.navLabel,
    href: experienceRoutes.reception.path,
  },
  { type: 'link', label: experienceRoutes.hotel.navLabel, href: experienceRoutes.hotel.path },
  { type: 'link', label: 'Contact Us', href: '/contact' },
]

export const publicContentNav = [{ label: 'FAQ', href: '/faq' }] as const

export const publicFooterQuickLinks: PublicNavItem[] = publicMainNav