import { PublicContentShell } from '@/public/components/PublicContentShell'
import { BookNowButton } from '@/public/booking/BookNowButton'
import { publicContact } from '@/public/content/public-contact'

const channels = [
  {
    label: 'Phone',
    value: publicContact.phoneDisplay,
    href: publicContact.phoneTel,
  },
  {
    label: 'Address',
    value: publicContact.addressSingleLine,
  },
  {
    label: 'Location',
    value: 'Open in Google Maps',
    href: publicContact.mapsUrl,
    external: true,
  },
  {
    label: 'Facebook',
    value: 'Gran Esperanza Hotel',
    href: publicContact.facebookUrl,
    external: true,
  },
] as const

export function ContactPage() {
  return (
    <PublicContentShell
      eyebrow="Contact us"
      title="We are happy to hear from you"
      lead="Reach us at the number below, message us on Facebook, or get directions to our Santa Rosa location."
    >
      <ul className="not-prose space-y-4">
        {channels.map((item) => (
          <li
            key={item.label}
            className="rounded-[10px] border border-[var(--public-border)] bg-[var(--color-white)] px-5 py-4"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-champagne)]">
              {item.label}
            </p>
            {'href' in item && item.href ? (
              <a
                href={item.href}
                target={'external' in item && item.external ? '_blank' : undefined}
                rel={'external' in item && item.external ? 'noopener noreferrer' : undefined}
                className="mt-1 block text-base font-medium text-[var(--color-espresso)] hover:text-[var(--color-olive)]"
              >
                {item.value}
              </a>
            ) : (
              <p className="mt-1 text-base font-medium text-[var(--color-espresso)]">{item.value}</p>
            )}
          </li>
        ))}
      </ul>
      <p className="text-base leading-relaxed">
        For confirmed bookings, use Book Now so we can capture your branch, dates, and party size.
        For general questions, phone or Facebook are fastest.
      </p>
      <BookNowButton>Start a booking</BookNowButton>
    </PublicContentShell>
  )
}