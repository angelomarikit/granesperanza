import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/core/ui/Button'
import { cn } from '@/lib/utils'
import { BookJourneyButton } from '@/public/booking/BookJourneyButton'
import type { BookingJourney } from '@/public/booking/booking-journeys'
import { useRevealOnScroll } from '@/public/hooks/useRevealOnScroll'

const pad = 'px-5 py-14 sm:px-8 sm:py-16 lg:px-16 lg:py-20 xl:px-20'
const container = 'mx-auto w-full max-w-[1400px]'

function reveal(revealed: boolean) {
  return cn(
    'transition duration-[600ms] ease-out motion-reduce:transition-none',
    revealed ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
    'motion-reduce:translate-y-0 motion-reduce:opacity-100',
  )
}

export function ExperienceHero({
  eyebrow,
  title,
  description,
  image,
  imageSrcSet,
  imageSizes = '100vw',
  imagePosition = 'center',
  breadcrumb,
  cta,
}: {
  eyebrow: string
  title: string
  description: string
  image: string
  imageSrcSet?: string
  imageSizes?: string
  imagePosition?: string
  breadcrumb: string
  cta?: ReactNode
}) {
  return (
    <section className="relative isolate min-h-[min(72vh,28rem)] sm:min-h-[420px] lg:min-h-[560px]">
      <img
        src={image}
        srcSet={imageSrcSet}
        sizes={imageSrcSet ? imageSizes : undefined}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: imagePosition }}
        decoding="async"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1a1612]/90 via-[#1a1612]/50 to-transparent" />
      <div
        className={cn(
          container,
          pad,
          'relative flex min-h-[inherit] flex-col justify-end pb-8 sm:pb-14',
        )}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B69B72]">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl font-display text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-tight text-white">
          {title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-[1.7] text-white/90 sm:text-lg">{description}</p>
        {cta ? (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap [&_a]:w-full sm:[&_a]:w-auto [&_button]:w-full sm:[&_button]:w-auto">
            {cta}
          </div>
        ) : null}
        <nav aria-label="Breadcrumb" className="mt-6 text-sm text-white/70">
          <Link to="/" className="hover:text-white">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-white">{breadcrumb}</span>
        </nav>
      </div>
    </section>
  )
}

export function ExperienceIntro({
  eyebrow,
  heading,
  children,
  bg = 'ivory',
}: {
  eyebrow: string
  heading: string
  children: ReactNode
  bg?: 'ivory' | 'white'
}) {
  const { ref, revealed } = useRevealOnScroll()
  return (
    <section ref={ref} className={cn(pad, bg === 'ivory' ? 'bg-[#F7F6F2]' : 'bg-white')}>
      <div className={cn(container, reveal(revealed), 'max-w-3xl')}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B69B72]">{eyebrow}</p>
        <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold text-[#29241F]">
          {heading}
        </h2>
        <div className="mt-6 space-y-4 text-base leading-[1.7] text-[#676259] sm:text-lg">{children}</div>
      </div>
    </section>
  )
}

export function ExperienceSplit({
  title,
  body,
  image,
  imageAlt,
  reverse,
  cta,
}: {
  title: string
  body: ReactNode
  image: string
  imageAlt: string
  reverse?: boolean
  cta?: ReactNode
}) {
  const { ref, revealed } = useRevealOnScroll()
  return (
    <section ref={ref} className={cn(pad, 'bg-white')}>
      <div
        className={cn(
          container,
          reveal(revealed),
          'grid items-center gap-10 lg:grid-cols-2 lg:gap-16',
        )}
      >
        <div className={cn(reverse && 'lg:order-2')}>
          <h2 className="font-display text-[clamp(1.5rem,2.5vw,2.25rem)] font-semibold text-[#29241F]">
            {title}
          </h2>
          <div className="mt-4 space-y-4 text-base leading-[1.7] text-[#676259]">{body}</div>
          {cta ? <div className="mt-8">{cta}</div> : null}
        </div>
        <div className={cn('overflow-hidden rounded-[6px]', reverse && 'lg:order-1')}>
          <img
            src={image}
            alt={imageAlt}
            loading="lazy"
            className="h-full max-h-[480px] w-full object-cover transition duration-500 hover:scale-[1.02]"
          />
        </div>
      </div>
    </section>
  )
}

export function ExperienceOfferings({
  eyebrow,
  heading,
  items,
  bg = 'ivory',
}: {
  eyebrow: string
  heading: string
  items: string[]
  bg?: 'ivory' | 'white'
}) {
  const { ref, revealed } = useRevealOnScroll()
  return (
    <section ref={ref} className={cn(pad, bg === 'ivory' ? 'bg-[#F7F6F2]' : 'bg-white')}>
      <div className={cn(container, reveal(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B69B72]">{eyebrow}</p>
        <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold text-[#29241F]">
          {heading}
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li
              key={item}
              className="border-l-2 border-[#65734D] bg-white px-5 py-4 text-base text-[#29241F] shadow-sm"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function ExperienceGallery({
  eyebrow,
  heading,
  description,
  images,
}: {
  eyebrow: string
  heading: string
  description: string
  images: { src: string; alt: string }[]
}) {
  const { ref, revealed } = useRevealOnScroll()
  return (
    <section ref={ref} className={cn(pad, 'bg-[#F7F6F2]')}>
      <div className={cn(container, reveal(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B69B72]">{eyebrow}</p>
        <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold text-[#29241F]">
          {heading}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-[1.7] text-[#676259]">{description}</p>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {images.map((img) => (
            <figure
              key={img.src}
              className="aspect-[4/5] overflow-hidden rounded-[6px] sm:aspect-[3/4]"
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
              />
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

export function ExperienceBookBand({
  eyebrow,
  heading,
  description,
  journey,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: {
  eyebrow: string
  heading: string
  description: string
  journey: BookingJourney['id']
  primaryLabel: string
  secondaryHref?: string
  secondaryLabel?: string
}) {
  const { ref, revealed } = useRevealOnScroll()
  return (
    <section ref={ref} className={cn(pad, 'bg-[#29241F] text-white')}>
      <div className={cn(container, reveal(revealed), 'text-center')}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B69B72]">{eyebrow}</p>
        <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold">{heading}</h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-[1.7] text-white/85 sm:text-lg">
          {description}
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <BookJourneyButton journey={journey}>{primaryLabel}</BookJourneyButton>
          {secondaryHref && secondaryLabel ? (
            <Link to={secondaryHref}>
              <Button type="button" variant="secondary" className="w-full sm:w-auto">
                {secondaryLabel}
              </Button>
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}