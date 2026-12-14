import { Link } from 'react-router-dom'

import { Button } from '@/core/ui/Button'
import { PublicPageMeta } from '@/public/components/PublicPageMeta'
import {
  ExperienceBookBand,
  ExperienceGallery,
  ExperienceHero,
  ExperienceIntro,
  ExperienceOfferings,
  ExperienceSplit,
} from '@/public/components/experiences/ExperiencePageBlocks'
import { BookJourneyButton } from '@/public/booking/BookJourneyButton'
import { galleryAlts, heroImageFor, imagesFor } from '@/public/experiences/experience-images'
import { experienceRoutes } from '@/public/experiences/experience-routes'

const imgs = imagesFor('salon')
const hero = heroImageFor('salon')
const pick = (i: number, fallback: string) => imgs[i] ?? fallback

export function SalonWellnessPage() {
  return (
    <>
      <PublicPageMeta
        title="Salon, Aesthetic & Wellness | Gran Esperanza"
        description="Personalized beauty and spa services at Gran Esperanza Main and SM branches in Santa Rosa, Laguna — hair, aesthetics, nails, massage, and wellness."
        canonicalPath={experienceRoutes.salon.path}
        ogImage={hero.jpegFallback}
      />
      <ExperienceHero
        eyebrow="SALON & WELLNESS"
        title="Time for you — beauty, aesthetics, and calm"
        description="Step into a welcoming salon and spa where skilled therapists and stylists help you look refreshed, feel restored, and leave a little lighter."
        image={hero.src}
        imageSrcSet={hero.srcSet}
        imagePosition="68% center"
        breadcrumb="Salon & Wellness"
        cta={
          <>
            <BookJourneyButton journey="salon">Book an appointment</BookJourneyButton>
            <Link to="/contact">
              <Button type="button" variant="secondary">
                Ask about services
              </Button>
            </Link>
          </>
        }
      />
      <ExperienceIntro eyebrow="WELCOME" heading="Personalized care in a relaxed setting">
        <p>
          Gran Esperanza brings together salon services, aesthetic treatments, and spa rituals under
          one roof. Whether you are preparing for a celebration, maintaining your everyday routine, or
          carving out quiet time for yourself, our team focuses on comfort, quality, and attention to
          detail.
        </p>
        <p>
          Services are available at our <strong>Gran Esperanza Main Branch</strong> and our{' '}
          <strong>SM Branch</strong> — choose the location that fits your day when you book online.
        </p>
      </ExperienceIntro>
      <ExperienceSplit
        title="Aesthetic & spa spaces designed to unwind"
        image={pick(1, pick(0, ''))}
        imageAlt="Salon and spa interior at Gran Esperanza"
        body={
          <>
            <p>
              Soft lighting, clean treatment rooms, and a calm pace set the tone from the moment you
              arrive. Our aesthetic and spa areas are meant for unhurried appointments — so you can
              breathe, reset, and enjoy the experience.
            </p>
            <p>
              From facials and skin care to massage and body treatments, each visit is tailored to
              what you need that day.
            </p>
          </>
        }
        cta={<BookJourneyButton journey="salon">Book an appointment</BookJourneyButton>}
      />
      <ExperienceSplit
        title="Salon services with a thoughtful touch"
        reverse
        image={pick(2, pick(0, ''))}
        imageAlt="Hair and beauty services at Gran Esperanza"
        body={
          <>
            <p>
              Hair care, nail services, and everyday beauty treatments are performed by experienced
              staff who listen first and recommend what suits you — not a one-size-fits-all menu.
            </p>
            <p>
              Pair a salon visit with other Gran Esperanza experiences: stay overnight at the
              boutique hotel, or celebrate with family in our reception spaces.
            </p>
          </>
        }
        cta={
          <BookJourneyButton journey="salon" variant="secondary">
            Check availability
          </BookJourneyButton>
        }
      />
      <ExperienceOfferings
        eyebrow="WHAT WE OFFER"
        heading="Services you can book"
        bg="white"
        items={[
          'Hair care and salon styling',
          'Facial and aesthetic treatments',
          'Nail care and beauty services',
          'Massage and spa treatments',
          'Wellness and relaxation rituals',
          'Branch choice: Main or SM',
        ]}
      />
      <ExperienceGallery
        eyebrow="INSIDE THE SPA"
        heading="See the atmosphere"
        description="Real moments from our salon and wellness spaces — the details, the calm, and the care that define every visit."
        images={galleryAlts('Salon and spa', 8, imgs)}
      />
      <ExperienceSplit
        title="Two branches, one standard of care"
        image={pick(3, pick(0, ''))}
        imageAlt="Wellness treatment at Gran Esperanza"
        body={
          <>
            <p>
              Our Main Branch sits within the Gran Esperanza destination in Santa Rosa — ideal when
              you are combining a treatment with a hotel stay or event. The SM Branch offers the
              same commitment to service with convenient access for quick appointments and regular
              upkeep.
            </p>
            <p>
              When you book, you will select your branch and preferred time. Our team confirms
              availability and welcomes you on arrival.
            </p>
          </>
        }
      />
      <ExperienceBookBand
        eyebrow="READY WHEN YOU ARE"
        heading="Book your salon or spa visit"
        description="Choose your branch, service, and time — we will guide you through the rest in a few simple steps."
        journey="salon"
        primaryLabel="Book an appointment"
        secondaryHref="/contact"
        secondaryLabel="Ask a question"
      />
    </>
  )
}