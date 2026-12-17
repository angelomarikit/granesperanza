import { BookNowButton } from '@/public/booking/BookNowButton'
import { EditorialVideoShowcase } from '@/public/components/EditorialVideoShowcase'
import { ExperienceMarqueeShowcase } from '@/public/components/ExperienceMarqueeShowcase'
import { ExteriorGalleryShowcase } from '@/public/components/ExteriorGalleryShowcase'
import { PublicHero } from '@/public/components/PublicHero'
import { PublicPageMeta } from '@/public/components/PublicPageMeta'

export function PublicLandingPage() {
  return (
    <>
      <PublicPageMeta
        title="Gran Esperanza Boutique Hotel & Spa | Santa Rosa, Laguna"
        description="Salon & wellness, reception & events, and boutique hotel — three experiences, one destination in Santa Rosa, Laguna."
        ogTitle="Gran Esperanza — Three Experiences, One Destination"
        ogDescription="Book salon appointments, celebrations, and boutique hotel stays in Santa Rosa, Laguna."
        ogImage="/brand/og-default.jpg"
        canonicalPath="/"
      />
      <PublicHero />
      <ExperienceMarqueeShowcase />
      <EditorialVideoShowcase />
      <ExteriorGalleryShowcase />

      <section className="border-y border-[var(--public-border)] bg-[var(--color-white)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-champagne)]">
              Salon &amp; Wellness
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--color-espresso)]">
              Choose your branch
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--public-text-muted)]">
              Main and SM branches share services online — you will confirm the branch on the
              appointment form.
            </p>
          </div>
          <BookNowButton className="w-full sm:w-auto">Book salon appointment</BookNowButton>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12 text-center text-sm text-[var(--public-text-muted)] md:px-8">
        Event inquiries are not confirmed until our team sends a quotation. Payment at visit unless
        otherwise arranged with the hotel or events team.
      </section>
    </>
  )
}