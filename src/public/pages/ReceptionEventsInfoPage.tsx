import { Link } from 'react-router-dom'

import { BookJourneyButton } from '@/public/booking/BookJourneyButton'
import { Button } from '@/core/ui/Button'
import {
  ExperienceBookBand,
  ExperienceGallery,
  ExperienceHero,
  ExperienceIntro,
  ExperienceOfferings,
  ExperienceSplit,
} from '@/public/components/experiences/ExperiencePageBlocks'
import { PublicPageMeta } from '@/public/components/PublicPageMeta'
import { galleryAlts, heroImageFor, imagesFor } from '@/public/experiences/experience-images'
import { experienceRoutes } from '@/public/experiences/experience-routes'

const imgs = imagesFor('reception')
const hero = heroImageFor('reception')
const pick = (i: number) => imgs[i] ?? imgs[0] ?? '/brand/exterior/exterior-night.jpg'

export function ReceptionEventsInfoPage() {
  return (
    <>
      <PublicPageMeta
        title="Reception & Events | Gran Esperanza"
        description="Celebrate birthdays, family gatherings, and special occasions at Gran Esperanza in Santa Rosa, Laguna. Submit an event inquiry and our team will follow up with a quotation."
        canonicalPath={experienceRoutes.reception.path}
        ogImage={hero.jpegFallback}
      />
      <ExperienceHero
        eyebrow="RECEPTION & EVENTS"
        title="Gatherings made meaningful"
        description="From intimate celebrations to milestone occasions, our reception and events team helps you welcome guests in a warm, beautifully prepared setting."
        image={hero.src}
        imageSrcSet={hero.srcSet}
        breadcrumb="Reception & Events"
        cta={
          <>
            <BookJourneyButton journey="reception">Request a quotation</BookJourneyButton>
            <Link to="/contact">
              <Button type="button" variant="secondary">
                Plan with our team
              </Button>
            </Link>
          </>
        }
      />
      <ExperienceIntro eyebrow="CELEBRATE WITH US" heading="Spaces for the moments that matter">
        <p>
          Life&apos;s special moments deserve a place that feels personal — not rushed, not generic.
          At Gran Esperanza, our reception and events experience is built around your guest list,
          your date, and the atmosphere you want to create.
        </p>
        <p>
          Share your plans through an online inquiry. Our events coordinators review your details,
          discuss venue needs, and follow up with a quotation. Inquiries are not confirmed until you
          accept the proposal — we keep expectations clear from the start.
        </p>
      </ExperienceIntro>
      <ExperienceSplit
        title="Warm venues for birthdays and family occasions"
        image={pick(1)}
        imageAlt="Reception venue setup at Gran Esperanza"
        body={
          <>
            <p>
              Whether you are marking a birthday, welcoming family home, or hosting an intimate
              gathering, we focus on layout, flow, and hospitality so you can be present with your
              guests.
            </p>
            <p>
              Our team coordinates with you on guest count, timing, and basic venue requirements
              before your event date.
            </p>
          </>
        }
        cta={<BookJourneyButton journey="reception">Plan your event</BookJourneyButton>}
      />
      <ExperienceSplit
        title="Evening celebrations under thoughtful lighting"
        reverse
        image={pick(2)}
        imageAlt="Evening reception at Gran Esperanza"
        body={
          <>
            <p>
              Evening events at Gran Esperanza carry the same boutique warmth as our hotel and spa —
              soft lighting, comfortable seating, and staff who understand Filipino hospitality.
            </p>
            <p>
              Pair your celebration with hotel stays for out-of-town guests, or salon appointments
              for the celebrating guests — all within one destination.
            </p>
          </>
        }
        cta={
          <Link to="/boutique-hotel">
            <Button variant="secondary" type="button">
              Explore boutique hotel
            </Button>
          </Link>
        }
      />
      <ExperienceOfferings
        eyebrow="EVENT TYPES"
        heading="How we can host you"
        items={[
          'Birthday celebrations',
          'Intimate gatherings',
          'Family occasions',
          'Special events and receptions',
          'Event inquiries and reservations',
          'Coordination with Gran Esperanza hospitality',
        ]}
      />
      <ExperienceGallery
        eyebrow="THE SETTING"
        heading="A look at our events spaces"
        description="Photographs from real celebrations and receptions at Gran Esperanza — layouts, décor, and the atmosphere your guests will remember."
        images={galleryAlts('Reception and events', 12, imgs)}
      />
      <ExperienceSplit
        title="How booking works"
        image={pick(4)}
        imageAlt="Event space at Gran Esperanza"
        body={
          <>
            <p>
              Submit an inquiry with your preferred date, estimated guest count, and any special
              requirements. We respond with next steps and a quotation tailored to your plan.
            </p>
            <p>
              Questions before you inquire? Our contact team is happy to help by phone or Facebook
              message.
            </p>
          </>
        }
        cta={
          <BookJourneyButton journey="reception" variant="secondary">
            Submit inquiry
          </BookJourneyButton>
        }
      />
      <ExperienceBookBand
        eyebrow="START YOUR PLAN"
        heading="Tell us about your occasion"
        description="Share your date, guest count, and vision — we will follow up with a quotation and clear next steps."
        journey="reception"
        primaryLabel="Plan your event"
        secondaryHref="/contact"
        secondaryLabel="Contact our team"
      />
    </>
  )
}