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

const imgs = imagesFor('hotel')
const hero = heroImageFor('hotel')
const pick = (i: number) =>
  imgs[i] ?? imgs[0] ?? '/brand/about/hero-day-facade.jpg'

export function BoutiqueHotelPage() {
  return (
    <>
      <PublicPageMeta
        title="Boutique Hotel | Gran Esperanza Santa Rosa Laguna"
        description="Comfortable boutique accommodations in Santa Rosa, Laguna near Enchanted Kingdom. Reserve a staycation or getaway at Gran Esperanza Boutique Hotel."
        canonicalPath={experienceRoutes.hotel.path}
        ogImage={hero.jpegFallback}
      />
      <ExperienceHero
        eyebrow="BOUTIQUE HOTEL"
        title="A comfortable retreat in Santa Rosa"
        description="Unwind in thoughtfully appointed rooms, enjoy warm hospitality, and stay close to Enchanted Kingdom and the best of Laguna."
        image={hero.src}
        imageSrcSet={hero.srcSet}
        breadcrumb="Boutique Hotel"
        cta={
          <>
            <BookJourneyButton journey="hotel">Check availability</BookJourneyButton>
            <Link to="/contact">
              <Button type="button" variant="secondary">
                Hotel inquiries
              </Button>
            </Link>
          </>
        }
      />
      <ExperienceIntro eyebrow="YOUR STAY" heading="Staycation comfort, boutique character">
        <p>
          Gran Esperanza Boutique Hotel welcomes couples, families, friends, and travelers looking
          for a memorable stay in Santa Rosa, Laguna. Our rooms are designed for rest — soft
          lighting, clean lines, and the quiet you need after a full day.
        </p>
        <p>
          Conveniently located near <strong>Enchanted Kingdom</strong>, we are an easy choice for
          weekend adventures paired with a relaxing night in. Prefer a slow staycation? Lounge areas,
          on-site dining partners, and spa services are steps away within the Gran Esperanza
          destination.
        </p>
      </ExperienceIntro>
      <ExperienceSplit
        title="Rooms that invite you to slow down"
        image={pick(1)}
        imageAlt="Boutique hotel room at Gran Esperanza"
        body={
          <>
            <p>
              Boutique accommodations include options such as our Suite Deluxe Room — comfortable
              bedding, practical amenities, and a calm atmosphere whether you stay one night or
              several.
            </p>
            <p>
              Check availability online by selecting your dates. Room types shown reflect what is
              open at the time of booking; individual room numbers are assigned by our front desk.
            </p>
          </>
        }
        cta={<BookJourneyButton journey="hotel">Book your stay</BookJourneyButton>}
      />
      <ExperienceSplit
        title="Arrive at a destination — not just a hotel"
        reverse
        image={pick(2)}
        imageAlt="Hotel common areas at Gran Esperanza"
        body={
          <>
            <p>
              Staying at Gran Esperanza means access to the full property: salon and spa appointments,
              event spaces for small celebrations, and the café and resto partners on the ground
              floor.
            </p>
            <p>
              Morning coffee, an afternoon treatment, an evening on the terrace — shape your stay the
              way you want.
            </p>
          </>
        }
        cta={
          <Link to="/salon-wellness">
            <Button variant="secondary" type="button">
              Explore salon & wellness
            </Button>
          </Link>
        }
      />
      <ExperienceOfferings
        eyebrow="STAY WITH US"
        heading="What guests enjoy"
        bg="white"
        items={[
          'Boutique accommodations',
          'Suite Deluxe Room',
          'Comfortable staycation experiences',
          'Relaxation and lounge areas',
          'Online room reservations',
          'Near Enchanted Kingdom, Santa Rosa',
        ]}
      />
      <ExperienceGallery
        eyebrow="INSIDE THE HOTEL"
        heading="Room and space highlights"
        description="A closer look at the rooms and shared spaces that make Gran Esperanza a welcoming place to stay."
        images={galleryAlts('Boutique hotel', imgs.length, imgs)}
      />
      <ExperienceSplit
        title="Plan a Laguna getaway"
        image="/brand/about/why-choose-building.jpg"
        imageAlt="Gran Esperanza boutique hotel exterior"
        body={
          <>
            <p>
              Santa Rosa offers theme parks, dining, and quick access to Metro Manila — Gran
              Esperanza gives you a relaxed home base with genuine Filipino hospitality.
            </p>
            <p>
              Traveling with a group? Ask about combining room reservations with event inquiries
              or group wellness appointments.
            </p>
          </>
        }
      />
      <ExperienceBookBand
        eyebrow="RESERVE YOUR DATES"
        heading="Your room is a few clicks away"
        description="Select check-in and check-out, choose an available room type, and submit your reservation request online."
        journey="hotel"
        primaryLabel="Book your stay"
        secondaryHref="/about"
        secondaryLabel="Learn about Gran Esperanza"
      />
    </>
  )
}