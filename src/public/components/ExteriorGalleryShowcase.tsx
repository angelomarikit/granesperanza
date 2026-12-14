import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

const shots = [
  {
    src: '/brand/exterior/exterior-night.jpg',
    webp: '/brand/exterior/exterior-night.webp',
    alt: 'Gran Esperanza boutique hotel exterior at evening with warm lighting',
    className: 'lg:col-span-7 lg:row-span-2',
    aspect: 'aspect-[3/4] lg:aspect-auto lg:min-h-full',
  },
  {
    src: '/brand/exterior/exterior-day-front.jpg',
    webp: '/brand/exterior/exterior-day-front.webp',
    alt: 'Front facade of Gran Esperanza with gold signage and landscaped entrance',
    className: 'lg:col-span-5',
    aspect: 'aspect-[4/3]',
  },
  {
    src: '/brand/exterior/exterior-garden.jpg',
    webp: '/brand/exterior/exterior-garden.webp',
    alt: 'Tropical garden walkway beside Gran Esperanza',
    className: 'lg:col-span-5',
    aspect: 'aspect-[3/4]',
  },
  {
    src: '/brand/exterior/exterior-day-west.jpg',
    webp: '/brand/exterior/exterior-day-west.webp',
    alt: 'Gran Esperanza building and salon wing under blue sky',
    className: 'lg:col-span-4',
    aspect: 'aspect-[4/3]',
  },
  {
    src: '/brand/exterior/exterior-lobby-evening.jpg',
    webp: '/brand/exterior/exterior-lobby-evening.webp',
    alt: 'Illuminated entrance and cafe pergola at Gran Esperanza',
    className: 'lg:col-span-8',
    aspect: 'aspect-[3/4] sm:aspect-[16/10]',
  },
] as const

function GalleryImage({
  shot,
  revealed,
}: {
  shot: (typeof shots)[number]
  revealed: boolean
}) {
  return (
    <figure
      className={cn(
        'group relative overflow-hidden rounded-[10px] bg-[var(--color-espresso)]/5 shadow-[0_12px_40px_-12px_rgba(41,36,31,0.18)]',
        shot.className,
        shot.aspect,
        'transition duration-700 ease-out',
        revealed ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
      )}
    >
      <picture className="block h-full w-full">
        <source srcSet={shot.webp} type="image/webp" />
        <img
          src={shot.src}
          alt={shot.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.02]"
        />
      </picture>
    </figure>
  )
}

export function ExteriorGalleryShowcase() {
  const sectionRef = useRef<HTMLElement>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setRevealed(true)
      },
      { threshold: 0.08 },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      className="border-y border-[var(--public-border)] bg-[var(--color-white)]"
      aria-labelledby="exterior-gallery-heading"
    >
      <div className="mx-auto max-w-6xl px-6 py-14 md:px-8 md:py-20">
        <div
          className={cn(
            'mx-auto max-w-3xl text-center transition duration-700 ease-out',
            revealed ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
          )}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-champagne)]">
            On the grounds
          </p>
          <h2
            id="exterior-gallery-heading"
            className="mt-3 font-display text-[clamp(1.75rem,4vw,2.75rem)] font-semibold leading-tight text-[var(--color-espresso)]"
          >
            A boutique address with room to breathe
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[var(--public-text-muted)] md:text-lg">
            From the moment you arrive, Gran Esperanza feels intentional — warm lighting at dusk,
            open façades by day, and quiet garden paths between appointments and check-in. Our
            building brings together the hotel, spa, café, and salon under one thoughtful roof, so
            every part of your stay stays unhurried and connected.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[var(--public-text-muted)] md:text-base">
            Whether you are visiting for an evening treatment, a weekend stay, or a celebration with
            family, the spaces outside set the tone: calm, welcoming, and unmistakably Gran
            Esperanza.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-12 lg:auto-rows-[minmax(180px,auto)] lg:gap-4">
          {shots.map((shot) => (
            <GalleryImage
              key={shot.src}
              shot={shot}
              revealed={revealed}
            />
          ))}
        </div>
      </div>
    </section>
  )
}