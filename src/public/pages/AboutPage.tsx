import {
  AboutCinematicHero,
  AboutClosingCta,
  AboutCoreValues,
  AboutExperiences,
  AboutLocation,
  AboutMissionVision,
  AboutOurStory,
  AboutPhotoGallery,
  AboutVideoSection,
  AboutWhyChoose,
} from '@/public/components/about/AboutSections'
import { PublicPageMeta } from '@/public/components/PublicPageMeta'
import { publicContact } from '@/public/content/public-contact'

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'Hotel',
  name: publicContact.businessName,
  description:
    'Boutique hotel, beauty and wellness services, and event receptions in Santa Rosa, Laguna near Enchanted Kingdom.',
  telephone: publicContact.phoneTel,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Block C2 Lot 15, Villa Caceres Commercial, Barangay Balibago',
    addressLocality: 'Santa Rosa',
    addressRegion: 'Laguna',
    postalCode: '4026',
    addressCountry: 'PH',
  },
  sameAs: [publicContact.facebookUrl],
}

export function AboutPage() {
  return (
    <>
      <PublicPageMeta
        title="About Us | Gran Esperanza Boutique Hotel & Spa - Santa Rosa, Laguna"
        description="Discover Gran Esperanza Boutique Hotel & Spa in Santa Rosa, Laguna. Experience boutique accommodations, beauty and wellness services, relaxation, and special celebrations in one destination."
        ogTitle="Discover Gran Esperanza Boutique Hotel & Spa"
        ogDescription="Experience comfort, beauty, wellness, and memorable celebrations in one destination in Santa Rosa, Laguna."
        ogImage="/brand/about/hero-day-facade.jpg"
        canonicalPath="/about"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <AboutCinematicHero />
      <AboutOurStory />
      <AboutExperiences />
      <AboutVideoSection />
      <AboutMissionVision />
      <AboutCoreValues />
      <AboutWhyChoose />
      <AboutPhotoGallery />
      <AboutLocation />
      <AboutClosingCta />
    </>
  )
}