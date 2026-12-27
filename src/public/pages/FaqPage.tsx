import { PublicContentShell } from '@/public/components/PublicContentShell'

const faqs = [
  {
    q: 'How do I book salon or wellness services?',
    a: 'Use Book Now and select Salon & Wellness. Choose your branch (Main or SM), service, and preferred time. We assign your therapist when we confirm the appointment.',
  },
  {
    q: 'Are event dates guaranteed after I submit an inquiry?',
    a: 'Reception and event inquiries are not confirmed until our events team reviews your date, guest count, and venue needs and sends a quotation or confirmation. We will contact you by phone or email.',
  },
  {
    q: 'Can I book a hotel stay without calling?',
    a: 'Yes. Choose Boutique Hotel in the booking flow, select Queen Deluxe (2 persons) or Suite Deluxe (4 persons), and submit a reservation request. Each room type can add 1 extra bed. Payment terms and check-in details are shared once your stay is confirmed.',
  },
  {
    q: 'Do you offer one invoice for hotel, events, and spa?',
    a: 'Packages can often be coordinated across divisions. Mention your plans when you inquire so we can connect you with the right coordinator.',
  },
  {
    q: 'What should I bring for a salon appointment?',
    a: 'Arrive a few minutes early with a valid ID if it is your first visit. If you have skin sensitivities or medical considerations, share them with our staff when booking or at check-in.',
  },
] as const

export function FaqPage() {
  return (
    <PublicContentShell
      eyebrow="FAQ"
      title="Questions guests ask often"
      lead="Quick answers about booking, confirmations, and what to expect when you visit Gran Esperanza."
    >
      <ul className="space-y-3 not-prose">
        {faqs.map((item) => (
          <li key={item.q}>
            <details className="group rounded-[10px] border border-[var(--public-border)] bg-[var(--color-white)] open:bg-[var(--color-ivory)]">
              <summary className="cursor-pointer list-none px-5 py-4 font-display text-base font-semibold text-[var(--color-espresso)] marker:hidden [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-4">
                  {item.q}
                  <span
                    className="text-lg font-normal text-[var(--color-champagne)] transition group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="border-t border-[var(--public-border)] px-5 py-4 text-sm leading-relaxed">
                {item.a}
              </p>
            </details>
          </li>
        ))}
      </ul>
    </PublicContentShell>
  )
}