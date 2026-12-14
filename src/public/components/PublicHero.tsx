import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { BookJourneyButton } from '@/public/booking/BookJourneyButton'
import { bookingJourneys } from '@/public/booking/booking-journeys'

const HERO_WIDTH = 2172
const HERO_HEIGHT = 724
const HERO_SRC = '/brand/hero.png'

export function PublicHero() {
  return (
    <section className="isolate w-full overflow-x-clip bg-[#1a1612]">
      <div className="relative lg:min-h-[min(52vh,36rem)] xl:min-h-[min(58vh,40rem)]">
        <div
          className={[
            'relative w-full overflow-hidden',
            'max-h-[min(38vh,16rem)]',
            'sm:max-h-[min(42vh,18rem)]',
            'md:max-h-[min(44vh,22rem)]',
            'lg:absolute lg:inset-0 lg:max-h-none',
          ].join(' ')}
        >
          <img
            src={HERO_SRC}
            alt=""
            width={HERO_WIDTH}
            height={HERO_HEIGHT}
            decoding="async"
            fetchPriority="high"
            className={[
              'h-full w-full object-cover object-[50%_32%]',
              'lg:h-full lg:min-h-full lg:object-cover lg:object-center',
            ].join(' ')}
          />
          <div
            className={[
              'pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1a1612]/20 via-transparent to-[#1a1612]',
              'lg:bg-gradient-to-r lg:from-[#1a1612]/88 lg:via-[#1a1612]/50 lg:to-[#1a1612]/15',
              'xl:from-[#1a1612]/82 xl:via-[#1a1612]/38',
            ].join(' ')}
            aria-hidden
          />
        </div>

        <div
          className={[
            'relative z-10 mx-auto flex w-full max-w-6xl flex-col',
            'px-5 pb-8 pt-5',
            'sm:px-6 sm:pb-10 sm:pt-6',
            'md:px-8 md:pb-12 md:pt-7',
            'lg:absolute lg:inset-0 lg:justify-center lg:px-10 lg:py-12',
            'xl:px-12',
          ].join(' ')}
        >
          <div className="w-full max-w-xl md:max-w-2xl lg:max-w-[42rem]">
            <h1 className="font-display text-[clamp(1.75rem,6vw,3.75rem)] font-semibold leading-[1.12] tracking-tight text-white">
              Three Experiences.
              <br />
              One Destination.
            </h1>
            <p className="mt-3 text-[0.65rem] font-semibold uppercase leading-relaxed tracking-[0.18em] text-white/80 sm:mt-4 sm:text-xs sm:tracking-[0.22em] lg:text-sm">
              <span className="block lg:inline">Salon &amp; Wellness</span>
              <span className="hidden lg:inline"> · </span>
              <span className="block lg:inline">Reception &amp; Events</span>
              <span className="hidden lg:inline"> · </span>
              <span className="block lg:inline">Boutique Hotel</span>
            </p>

            <ul
              id="booking-options"
              className={[
                'mt-5 grid gap-3',
                'sm:mt-7',
                'grid-cols-1',
                'sm:grid-cols-2',
                'md:grid-cols-1 md:gap-3.5',
                'lg:mt-8 lg:grid-cols-3 lg:gap-4',
              ].join(' ')}
            >
              {bookingJourneys.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col rounded-[10px] border border-white/25 bg-[#1a1612]/55 p-3.5 backdrop-blur-sm sm:bg-[#1a1612]/45 sm:p-4 md:max-w-xl md:p-5 lg:max-w-none"
                >
                  <Link
                    to={item.infoHref}
                    className="group flex flex-1 flex-col text-left transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span className="font-display text-sm font-semibold text-white sm:text-base lg:text-lg">
                      {item.title}
                    </span>
                    <span className="mt-1 flex-1 text-xs leading-snug text-white/75 sm:text-sm">
                      {item.description}
                    </span>
                    <span className="mt-2.5 inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-[var(--color-champagne)] group-hover:text-white sm:mt-3">
                      Learn more
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    </span>
                  </Link>
                  <BookJourneyButton journey={item.id} className="mt-2.5 w-full text-sm sm:mt-3">
                    Book
                  </BookJourneyButton>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}