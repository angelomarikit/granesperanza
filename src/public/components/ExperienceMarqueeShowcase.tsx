import { useMemo } from 'react'

import { Link } from 'react-router-dom'

import { BookNowButton } from '@/public/booking/BookNowButton'
import { Button } from '@/core/ui/Button'
import { experienceRoutes } from '@/public/experiences/experience-routes'
import {
  experienceTracks,
  type ExperienceTrack,
} from '@/public/content/experience-gallery'
import { cn } from '@/lib/utils'

function MarqueeRow({
  images,
  reverse,
  label,
}: {
  images: string[]
  reverse?: boolean
  label: string
}) {
  const loop = useMemo(() => [...images, ...images], [images])

  return (
    <div
      className="relative overflow-hidden"
      aria-label={label}
    >
      <div
        className={cn(
          'experience-marquee flex w-max gap-4',
          reverse && 'experience-marquee--reverse',
        )}
      >
        {loop.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="h-40 w-[min(72vw,18rem)] shrink-0 overflow-hidden rounded-[10px] bg-[var(--color-espresso)]/5 shadow-[0_8px_28px_-8px_rgba(41,36,31,0.2)] sm:h-52 sm:w-80 md:h-60 md:w-96"
          >
            <img
              src={src}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  )
}

function TrackBlock({
  track,
  reverse,
}: {
  track: ExperienceTrack
  reverse?: boolean
}) {
  return (
    <div className="space-y-5">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-champagne)]">
          {track.eyebrow}
        </p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-[var(--color-espresso)] sm:text-3xl">
          {track.title}
        </h3>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--public-text-muted)]">
          {track.description}
        </p>
        <Link
          to={
            track.id === 'salon'
              ? experienceRoutes.salon.path
              : track.id === 'reception'
                ? experienceRoutes.reception.path
                : experienceRoutes.hotel.path
          }
          className="mt-4 inline-block"
        >
          <Button type="button" variant="secondary" className="text-sm">
            Explore {track.eyebrow}
          </Button>
        </Link>
      </div>
      {track.images.length > 0 ? (
        <MarqueeRow
          images={track.images}
          reverse={reverse}
          label={`${track.eyebrow} photo gallery`}
        />
      ) : (
        <div className="mx-auto max-w-6xl px-5 sm:px-6 md:px-8">
          <div className="rounded-[10px] border border-dashed border-[var(--public-border)] bg-[var(--color-white)] px-6 py-10 text-center text-sm text-[var(--public-text-muted)]">
            Salon &amp; spa imagery coming soon — stay tuned for treatments, suites, and branch spaces.
          </div>
        </div>
      )}
    </div>
  )
}

export function ExperienceMarqueeShowcase() {
  return (
    <section
      className="overflow-hidden border-y border-[var(--public-border)] bg-[var(--color-ivory)] py-14 md:py-20"
      aria-labelledby="experience-marquee-heading"
    >
      <div className="mx-auto max-w-3xl px-5 text-center sm:px-6 md:max-w-2xl md:px-8 lg:max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-champagne)]">
          Inside Gran Esperanza
        </p>
        <h2
          id="experience-marquee-heading"
          className="mt-3 font-display text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-tight text-[var(--color-espresso)]"
        >
          Hotel, celebrations, and wellness — in motion
        </h2>
        <p className="mt-5 text-base leading-relaxed text-[var(--public-text-muted)] md:text-lg">
          A glimpse of the spaces our guests love — scroll through real moments from our boutique
          rooms, reception halls, and salon &amp; spa.
        </p>
      </div>

      <div className="mt-12 space-y-14 md:space-y-16">
        {experienceTracks.map((track, index) => (
          <TrackBlock key={track.id} track={track} reverse={index % 2 === 1} />
        ))}
      </div>

      <div className="mt-14 flex justify-center px-6">
        <BookNowButton>Plan your visit</BookNowButton>
      </div>
    </section>
  )
}