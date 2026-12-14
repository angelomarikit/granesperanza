import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'

import { BrandLogo } from '@/core/brand/BrandLogo'
import { BookNowButton } from '@/public/booking/BookNowButton'
import { BookingChooserModal } from '@/public/booking/BookingChooserModal'
import { BookingChooserProvider } from '@/public/booking/BookingChooserContext'
import { PublicVisitStrip } from '@/public/components/PublicVisitStrip'
import { publicContact } from '@/public/content/public-contact'
import { PublicDesktopNav, PublicMobileNavList } from '@/public/layout/PublicNavItems'
import { publicContentNav, publicFooterQuickLinks } from '@/public/layout/public-nav'
import { PublicFooterNavLink } from '@/public/layout/PublicFooterNavLink'

function PublicLayoutFrame() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div
      data-theme="public"
      className="min-h-dvh overflow-x-clip bg-[var(--public-surface)] text-[var(--public-text)]"
    >
      <header className="border-b border-[var(--public-border)] bg-[var(--color-ivory)]">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3 sm:px-6 sm:py-4 md:px-8 lg:px-16">
          <BrandLogo linkTo="/" size="nav" />
          <PublicDesktopNav />
          <div className="flex items-center gap-2">
            <BookNowButton className="hidden shrink-0 lg:inline-flex">Book Now</BookNowButton>
            <button
              type="button"
              className="inline-flex rounded-[8px] border border-[var(--public-border)] p-2 text-[var(--color-espresso)] lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="public-mobile-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <nav
            id="public-mobile-nav"
            className="border-t border-[var(--public-border)] bg-[var(--color-ivory)] px-5 py-4 lg:hidden"
            aria-label="Mobile"
          >
            <PublicMobileNavList onNavigate={() => setMenuOpen(false)} />
            <BookNowButton className="mt-4 w-full" onClick={() => setMenuOpen(false)}>
              Book Now
            </BookNowButton>
          </nav>
        ) : null}
      </header>

      <Outlet />

      <footer className="mt-16 bg-[var(--color-espresso)] text-[var(--color-ivory)]">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:px-16">
          <div className="sm:col-span-2 lg:col-span-1">
            <BrandLogo linkTo="/" size="footer" className="brightness-110" />
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              Gran Esperanza Boutique Hotel & Spa brings together hospitality, beauty, wellness, and
              memorable celebrations in one welcoming destination in Santa Rosa, Laguna.
            </p>
          </div>
          <div className="text-sm text-white/80">
            <p className="font-semibold text-white">Quick Links</p>
            <ul className="mt-3 space-y-2">
              {publicFooterQuickLinks.map((item) => (
                <li key={item.label}>
                  <PublicFooterNavLink item={item} />
                </li>
              ))}
            </ul>
          </div>
          <div className="text-sm text-white/80">
            <p className="font-semibold text-white">Explore</p>
            <ul className="mt-3 space-y-2">
              {publicContentNav.map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="text-xs font-semibold uppercase tracking-[0.14em] hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-sm text-white/80">
            <p className="font-semibold text-white">Contact</p>
            <address className="mt-3 not-italic leading-relaxed">
              {publicContact.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-3">
              <a href={publicContact.phoneTel} className="hover:text-white">
                {publicContact.phoneDisplay}
              </a>
            </p>
            <p className="mt-2">
              <a
                href={publicContact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                Official Gran Esperanza Facebook Page
              </a>
            </p>
            <p className="mt-4">
              <BookNowButton className="w-full sm:w-auto">Book Now</BookNowButton>
            </p>
          </div>
        </div>
        <PublicVisitStrip />
        <p className="border-t border-white/10 py-4 text-center text-xs text-white/50">
          © {new Date().getFullYear()} Gran Esperanza Boutique Hotel & Spa. All rights reserved.
        </p>
      </footer>

      <BookingChooserModal />
    </div>
  )
}

export function PublicLayout() {
  return (
    <BookingChooserProvider>
      <PublicLayoutFrame />
    </BookingChooserProvider>
  )
}