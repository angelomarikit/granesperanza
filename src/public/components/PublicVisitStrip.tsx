import { ExternalLink, MapPin, Phone } from 'lucide-react'

import { publicContact } from '@/public/content/public-contact'

export function PublicVisitStrip() {
  return (
    <div className="border-t border-white/10 bg-[#1f1b17]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-white">Visit us</p>
          <p className="mt-1 text-sm text-white/75">
            {publicContact.addressLines[0]} {publicContact.addressLines[1]}
          </p>
          <a
            href={publicContact.phoneTel}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[var(--color-champagne)] hover:text-white"
          >
            <Phone className="h-4 w-4" aria-hidden />
            {publicContact.phoneDisplay}
          </a>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <a
            href={publicContact.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[var(--color-champagne)] px-5 py-3 text-sm font-semibold text-[var(--color-espresso)] transition hover:bg-[var(--color-champagne-muted)]"
          >
            <MapPin className="h-4 w-4" aria-hidden />
            Get directions
            <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
          </a>
          <a
            href={publicContact.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-white/25 bg-transparent px-5 py-3 text-sm font-semibold text-white transition hover:border-white/50 hover:bg-white/5"
          >
            Facebook
            <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden />
          </a>
        </div>
      </div>
    </div>
  )
}