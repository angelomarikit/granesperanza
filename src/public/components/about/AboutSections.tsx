import {
  BadgeCheck,
  Heart,
  HeartHandshake,
  Maximize,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/core/ui/Button'
import { cn } from '@/lib/utils'
import { BookJourneyButton } from '@/public/booking/BookJourneyButton'
import { GalleryLightbox } from '@/public/components/about/GalleryLightbox'
import { aboutContainer, aboutSection, revealClass } from '@/public/components/about/about-layout'
import { publicContact } from '@/public/content/public-contact'
import { experienceTracks } from '@/public/content/experience-gallery'
import { experienceRoutes } from '@/public/experiences/experience-routes'
import { useRevealOnScroll } from '@/public/hooks/useRevealOnScroll'

const salonPhotos = experienceTracks.find((t) => t.id === 'salon')?.images ?? []

const VIDEO_SRC = '/brand/showcase.mp4'
const POSTER = '/brand/showcase-poster.webp'

const galleryPhotos = [
  {
    src: '/brand/about/hero-day-facade.jpg',
    alt: 'Gran Esperanza boutique hotel exterior in daylight',
    className: 'md:col-span-7 md:row-span-2 min-h-[240px] md:min-h-[320px]',
  },
  {
    src: '/brand/exterior/exterior-night.jpg',
    alt: 'Gran Esperanza exterior at evening with warm lighting',
    className: 'md:col-span-5',
  },
  {
    src: '/brand/exterior/exterior-day-front.jpg',
    alt: 'Front facade of Gran Esperanza with gold signage',
    className: 'md:col-span-5',
  },
  {
    src: '/brand/about/story-garden.jpg',
    alt: 'Garden walkway at Gran Esperanza',
    className: 'md:col-span-4',
  },
  {
    src:
      salonPhotos[1] ??
      salonPhotos[0] ??
      '/brand/experience/hotel/655998509_122233478660265421_2104355342876551236_n.jpg',
    alt: 'Salon and spa treatment space at Gran Esperanza',
    className: 'md:col-span-8',
  },
] as const

const experiences = [
  {
    id: 'salon',
    image: salonPhotos[0] ?? '/brand/about/hero-day-facade.jpg',
    title: 'Salon, Aesthetic & Wellness',
    description:
      'Experience personalized beauty and wellness services designed to help you look and feel your best. Our salon, aesthetic, and spa facilities offer a welcoming space where you can unwind, refresh, and dedicate time to yourself.',
    offerings: [
      'Hair Care and Salon Services',
      'Facial and Aesthetic Treatments',
      'Nail Care and Beauty Services',
      'Massage and Spa Treatments',
      'Wellness and Relaxation',
    ],
    branch:
      'Visit our Gran Esperanza Main Branch or explore our SM Branch for available services.',
    primary: { label: 'Book an Appointment', journey: 'salon' as const },
    secondary: { label: 'Explore Services', href: experienceRoutes.salon.path },
  },
  {
    id: 'reception',
    image: '/brand/experience/reception/565345917_122213293646265421_8294911256427041576_n.jpg',
    title: 'Reception & Events',
    description:
      "Celebrate life's meaningful moments in a welcoming setting designed for memorable gatherings. From intimate celebrations to special occasions, our reception and events experience provides a place for you and your guests to come together.",
    offerings: [
      'Birthday Celebrations',
      'Intimate Gatherings',
      'Family Occasions',
      'Special Events',
      'Event Inquiries and Reservations',
    ],
    primary: { label: 'Plan Your Event', journey: 'reception' as const },
    secondary: { label: 'Explore Event Packages', href: experienceRoutes.reception.path },
  },
  {
    id: 'hotel',
    image: '/brand/experience/hotel/655998509_122233478660265421_2104355342876551236_n.jpg',
    title: 'Boutique Hotel',
    description:
      'Discover a comfortable retreat where you can relax, recharge, and enjoy your time away from the everyday. Gran Esperanza Boutique Hotel welcomes couples, families, friends, and travelers looking for a memorable stay in Santa Rosa, Laguna.',
    extra:
      'Conveniently located near Enchanted Kingdom, our hotel provides a welcoming place to unwind after a day of adventure or simply enjoy a relaxing staycation.',
    offerings: [
      'Boutique Accommodations',
      'Suite Deluxe Room',
      'Comfortable Staycation Experiences',
      'Relaxation and Lounge Areas',
      'Room Reservations',
    ],
    primary: { label: 'Book Your Stay', journey: 'hotel' as const },
    secondary: { label: 'Explore Our Rooms', href: experienceRoutes.hotel.path },
  },
] as const

const values = [
  {
    title: 'Genuine Hospitality',
    description:
      'We welcome every guest with warmth, respect, and thoughtful service, creating an environment where everyone feels comfortable and valued.',
    Icon: HeartHandshake,
  },
  {
    title: 'Commitment to Quality',
    description:
      'We strive to maintain quality in our services, facilities, and guest experiences through attention to detail and continuous improvement.',
    Icon: BadgeCheck,
  },
  {
    title: 'Care and Well-Being',
    description:
      'We believe that relaxation, self-care, and personal well-being are essential parts of a meaningful lifestyle.',
    Icon: Heart,
  },
  {
    title: 'Memorable Experiences',
    description:
      'We value the moments that bring people together and aim to make every visit, stay, and celebration meaningful.',
    Icon: Sparkles,
  },
] as const

const benefits = [
  {
    title: 'An All-in-One Experience',
    description:
      'Enjoy boutique accommodations, beauty and wellness services, and opportunities for special celebrations in one convenient destination.',
  },
  {
    title: 'Personalized Service',
    description:
      'Experience thoughtful hospitality and services centered on your individual needs, preferences, and comfort.',
  },
  {
    title: 'Comfortable and Inviting Spaces',
    description:
      'Discover welcoming surroundings designed to help you relax, unwind, reconnect, and enjoy your time with us.',
  },
  {
    title: 'Convenient Location',
    description:
      'Located in Barangay Balibago, Santa Rosa, Laguna, Gran Esperanza is conveniently situated near Enchanted Kingdom, making it an ideal destination for a relaxing break or memorable getaway.',
  },
  {
    title: 'Experiences for Every Occasion',
    description:
      'Whether you are enjoying personal time, visiting with family and friends, celebrating a special moment, or planning a staycation, Gran Esperanza offers different ways to make your visit meaningful.',
  },
] as const

export function AboutCinematicHero() {
  return (
    <section className="relative isolate min-h-[420px] w-full sm:min-h-[500px] lg:min-h-[600px]">
      <img
        src="/brand/about/hero-day-facade.jpg"
        alt=""
        width={1600}
        height={900}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#1a1612]/88 via-[#1a1612]/55 to-[#1a1612]/25"
        aria-hidden
      />
      <div
        className={cn(
          aboutContainer,
          'relative flex min-h-[inherit] flex-col justify-end',
          aboutSection,
        )}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          ABOUT GRAN ESPERANZA
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.25rem,5vw,5rem)] font-semibold leading-[1.08] text-white">
          Where Comfort, Beauty and Celebrations Come Together.
        </h1>
        <p className="mt-5 max-w-xl text-base leading-[1.7] text-white/88 sm:text-lg">
          Discover a destination thoughtfully designed for relaxation, meaningful experiences, and
          memorable moments.
        </p>
        <nav aria-label="Breadcrumb" className="mt-8 text-sm text-white/70">
          <Link to="/" className="hover:text-white">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-white">About Us</span>
        </nav>
      </div>
    </section>
  )
}

export function AboutOurStory() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section
      ref={ref}
      id="our-story"
      className={cn('bg-[#F7F6F2]', aboutSection, revealClass(revealed))}
      aria-labelledby="about-story-heading"
    >
      <div
        className={cn(
          aboutContainer,
          'grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16',
        )}
      >
        <div className="relative">
          <img
            src="/brand/about/story-building.jpg"
            alt="Gran Esperanza boutique hotel building"
            loading="lazy"
            className="w-full rounded-[6px] object-cover shadow-[0_20px_50px_-20px_rgba(41,36,31,0.25)]"
          />
          <img
            src="/brand/about/story-garden.jpg"
            alt="Garden path at Gran Esperanza"
            loading="lazy"
            className="absolute -bottom-8 -right-4 hidden w-[45%] rounded-[6px] border-4 border-[#F7F6F2] object-cover shadow-lg sm:block"
          />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
            OUR STORY
          </p>
          <h2
            id="about-story-heading"
            className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
          >
            More Than a Destination.
          </h2>
          <div className="my-6 h-px w-16 bg-[var(--color-champagne)]" aria-hidden />
          <StoryParagraph>
            Welcome to Gran Esperanza Boutique Hotel & Spa, a destination in Santa Rosa, Laguna, where
            modern hospitality meets beauty, wellness, and relaxation.
          </StoryParagraph>
          <StoryParagraph className="mt-4">
            We bring together comfortable accommodations, personalized beauty and wellness services,
            and spaces for meaningful celebrations under one destination. Gran Esperanza offers an
            inviting environment where guests can take a break from their everyday routines and enjoy
            experiences designed around their comfort and well-being.
          </StoryParagraph>
          <StoryParagraph className="mt-4">
            Whether you are planning a relaxing staycation, treating yourself to a rejuvenating
            wellness experience, preparing for a special occasion, or spending quality time with your
            loved ones, Gran Esperanza welcomes you with thoughtful service and genuine Filipino
            hospitality.
          </StoryParagraph>
          <StoryParagraph className="mt-4">
            We believe that memorable experiences begin with care, comfort, and attention to detail.
            Our goal is to make every visit an opportunity to relax, reconnect, celebrate, and create
            lasting memories.
          </StoryParagraph>
          <a href="#our-experiences" className="mt-8 inline-block scroll-smooth">
            <Button type="button" variant="secondary">
              Discover Our Experiences
            </Button>
          </a>
        </div>
      </div>
    </section>
  )
}

function StoryParagraph({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <p className={cn('text-base leading-[1.7] text-[#676259] sm:text-lg', className)}>{children}</p>
  )
}

export function AboutExperiences() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section
      ref={ref}
      id="our-experiences"
      className={cn('bg-white', aboutSection)}
      aria-labelledby="about-experiences-heading"
    >
      <div className={cn(aboutContainer, revealClass(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          OUR EXPERIENCES
        </p>
        <h2
          id="about-experiences-heading"
          className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
        >
          Three Experiences. One Destination.
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-[1.7] text-[#676259]">
          Discover the different experiences that make Gran Esperanza a destination for relaxation,
          self-care, celebrations, and memorable stays.
        </p>

        <div className="mt-14 grid gap-10 lg:grid-cols-3 lg:gap-8">
          {experiences.map((exp) => (
            <article
              key={exp.id}
              id={`experience-${exp.id}`}
              className="flex flex-col border border-[#E4E2DD] bg-[#F7F6F2]"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src={exp.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <h3 className="font-display text-2xl font-semibold text-[var(--color-espresso)]">
                  {exp.title}
                </h3>
                <p className="mt-4 text-base leading-[1.7] text-[#676259]">{exp.description}</p>
                {'extra' in exp && exp.extra ? (
                  <p className="mt-4 text-base leading-[1.7] text-[#676259]">{exp.extra}</p>
                ) : null}
                {'branch' in exp && exp.branch ? (
                  <p className="mt-4 text-sm leading-[1.7] text-[#676259]">{exp.branch}</p>
                ) : null}
                <p className="mt-4 text-sm font-semibold text-[var(--color-espresso)]">
                  Key Offerings:
                </p>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-[#676259]">
                  {exp.offerings.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-col gap-3">
                  <BookJourneyButton journey={exp.primary.journey} className="w-full">
                    {exp.primary.label}
                  </BookJourneyButton>
                  <Link to={exp.secondary.href}>
                    <Button variant="secondary" type="button" className="w-full">
                      {exp.secondary.label}
                    </Button>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function AboutVideoSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false)
  const [shouldLoad, setShouldLoad] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const onChange = () => setReduceMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const node = sectionRef.current
    if (!node) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (entry.isIntersecting) setShouldLoad(true)
      },
      { threshold: [0, 0.15] },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !shouldLoad) return
    if (reduceMotion) {
      video.pause()
      setPlaying(false)
      return
    }
    if (visible) {
      if (video.readyState < 2) video.load()
      void video.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    } else {
      video.pause()
      setPlaying(false)
    }
  }, [visible, shouldLoad, reduceMotion])

  const togglePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    setShouldLoad(true)
    if (video.paused) void video.play().then(() => setPlaying(true))
    else {
      video.pause()
      setPlaying(false)
    }
  }, [])

  const toggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }, [])

  const toggleFullscreen = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void video.requestFullscreen()
  }, [])

  return (
    <section
      ref={sectionRef}
      id="about-video"
      className={cn('bg-[#F7F6F2]', aboutSection)}
      aria-labelledby="about-video-heading"
    >
      <div className={cn(aboutContainer, 'grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center')}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
            A CLOSER LOOK
          </p>
          <h2
            id="about-video-heading"
            className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
          >
            Experience Gran Esperanza.
          </h2>
          <StoryParagraph className="mt-6">
            Step inside Gran Esperanza and discover the spaces that bring comfort, beauty, and
            relaxation together.
          </StoryParagraph>
          <StoryParagraph className="mt-4">
            From inviting interiors and personalized wellness facilities to peaceful areas where you
            can take a moment for yourself, every visit offers an opportunity to slow down, recharge,
            and enjoy something special.
          </StoryParagraph>
          <StoryParagraph className="mt-4">
            Take a closer look at what awaits you and discover your next experience with us.
          </StoryParagraph>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#our-experiences">
              <Button variant="secondary" type="button" className="w-full sm:w-auto">
                Explore Our Experiences
              </Button>
            </a>
            <BookJourneyButton journey="salon" className="w-full sm:w-auto">
              Book an Appointment
            </BookJourneyButton>
          </div>
        </div>
        <div className="flex flex-col items-center lg:items-end">
          <div
            className="w-full max-w-[400px] overflow-hidden rounded-[6px] bg-[var(--color-espresso)] shadow-[0_24px_48px_-12px_rgba(41,36,31,0.28)]"
            style={{ aspectRatio: '9 / 16' }}
          >
            <video
              ref={videoRef}
              className="h-full w-full object-contain"
              poster={POSTER}
              preload="none"
              playsInline
              muted
              loop
              aria-label="Gran Esperanza promotional video"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            >
              {shouldLoad ? <source src={VIDEO_SRC} type="video/mp4" /> : null}
            </video>
          </div>
          <div className="mt-4 flex w-full max-w-[400px] flex-wrap justify-center gap-2 lg:justify-end">
            <VideoCtl label={playing ? 'Pause video' : 'Play video'} onClick={togglePlay}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </VideoCtl>
            <VideoCtl label={muted ? 'Unmute video' : 'Mute video'} onClick={toggleMute}>
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </VideoCtl>
            <VideoCtl label="Enter fullscreen" onClick={toggleFullscreen}>
              <Maximize className="h-4 w-4" />
            </VideoCtl>
          </div>
        </div>
      </div>
    </section>
  )
}

function VideoCtl({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[6px] border border-[#E4E2DD] bg-white px-4 py-2.5 text-[var(--color-espresso)] shadow-sm hover:bg-[#F7F6F2]"
    >
      {children}
    </button>
  )
}

export function AboutMissionVision() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section
      ref={ref}
      className={cn('bg-white', aboutSection)}
      aria-labelledby="about-purpose-heading"
    >
      <div className={cn(aboutContainer, revealClass(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          WHAT DRIVES US
        </p>
        <h2
          id="about-purpose-heading"
          className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
        >
          Our Purpose and Commitment.
        </h2>
        <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-12">
          <div className="border-l-2 border-[var(--color-champagne)] pl-6">
            <h3 className="font-display text-2xl font-semibold text-[var(--color-espresso)]">
              Our Mission
            </h3>
            <StoryParagraph className="mt-4">
              To provide exceptional hospitality, personalized beauty and wellness experiences, and
              memorable celebrations through genuine care, quality service, and comfortable
              surroundings.
            </StoryParagraph>
            <StoryParagraph className="mt-4">
              We aim to create a welcoming environment where every guest feels valued, cared for,
              and inspired to return.
            </StoryParagraph>
          </div>
          <div className="border-l-2 border-[var(--color-champagne)] pl-6">
            <h3 className="font-display text-2xl font-semibold text-[var(--color-espresso)]">
              Our Vision
            </h3>
            <StoryParagraph className="mt-4">
              To become a trusted destination for hospitality, beauty, wellness, and lifestyle
              experiences in Laguna, recognized for our commitment to quality, customer satisfaction,
              and meaningful experiences.
            </StoryParagraph>
            <StoryParagraph className="mt-4">
              We aspire to bring people together through spaces that encourage relaxation,
              confidence, connection, and celebration.
            </StoryParagraph>
          </div>
        </div>
      </div>
    </section>
  )
}

export function AboutCoreValues() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section ref={ref} className={cn('bg-[#F7F6F2]', aboutSection)} aria-labelledby="about-values-heading">
      <div className={cn(aboutContainer, revealClass(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          OUR VALUES
        </p>
        <h2
          id="about-values-heading"
          className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
        >
          The Heart of Gran Esperanza.
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-[1.7] text-[#676259]">
          Our approach to hospitality is guided by the values that shape every experience we offer.
        </p>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ title, description, Icon }) => (
            <div key={title} className="border-t border-[#E4E2DD] pt-6">
              <Icon className="h-6 w-6 text-[var(--color-olive)]" aria-hidden />
              <h3 className="mt-4 font-display text-xl font-semibold text-[var(--color-espresso)]">
                {title}
              </h3>
              <p className="mt-3 text-base leading-[1.7] text-[#676259]">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function AboutWhyChoose() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section
      ref={ref}
      className={cn('bg-white', aboutSection)}
      aria-labelledby="about-why-heading"
    >
      <div
        className={cn(
          aboutContainer,
          'grid gap-12 lg:grid-cols-2 lg:items-center',
          revealClass(revealed),
        )}
      >
        <img
          src="/brand/about/why-choose-building.jpg"
          alt="Gran Esperanza building and garden surroundings"
          loading="lazy"
          className="w-full rounded-[6px] object-cover"
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
            THE GRAN ESPERANZA DIFFERENCE
          </p>
          <h2
            id="about-why-heading"
            className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
          >
            Everything You Need, All in One Destination.
          </h2>
          <ul className="mt-8 divide-y divide-[#E4E2DD]">
            {benefits.map((b) => (
              <li key={b.title} className="py-5 first:pt-0">
                <h3 className="font-display text-xl font-semibold text-[var(--color-espresso)]">
                  {b.title}
                </h3>
                <p className="mt-2 text-base leading-[1.7] text-[#676259]">{b.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function AboutPhotoGallery() {
  const { ref, revealed } = useRevealOnScroll()
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null)

  return (
    <section
      ref={ref}
      id="about-gallery"
      className={cn('bg-[#F7F6F2]', aboutSection)}
      aria-labelledby="about-gallery-heading"
    >
      <div className={cn(aboutContainer, revealClass(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          EXPLORE OUR SPACE
        </p>
        <h2
          id="about-gallery-heading"
          className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
        >
          A Glimpse of Gran Esperanza.
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-[1.7] text-[#676259]">
          Discover the inviting spaces, thoughtful details, and welcoming atmosphere that make every
          visit to Gran Esperanza a unique experience.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-12 lg:auto-rows-[200px]">
          {galleryPhotos.map((photo) => (
            <button
              key={photo.src}
              type="button"
              className={cn(
                'group relative overflow-hidden rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-olive)]',
                photo.className,
              )}
              onClick={() => setLightbox({ src: photo.src, alt: photo.alt })}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="secondary"
          className="mt-8"
          onClick={() => setLightbox({ src: galleryPhotos[0].src, alt: galleryPhotos[0].alt })}
        >
          View Gallery
        </Button>
      </div>
      <GalleryLightbox
        src={lightbox?.src ?? null}
        alt={lightbox?.alt ?? ''}
        onClose={() => setLightbox(null)}
      />
    </section>
  )
}

export function AboutLocation() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section
      ref={ref}
      className={cn('bg-white', aboutSection)}
      aria-labelledby="about-location-heading"
    >
      <div className={cn(aboutContainer, revealClass(revealed))}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          COME AND VISIT US
        </p>
        <h2
          id="about-location-heading"
          className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold text-[var(--color-espresso)]"
        >
          Your Next Destination in Santa Rosa, Laguna.
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-[1.7] text-[#676259]">
          Whether you are planning a relaxing getaway, looking for beauty and wellness services, or
          preparing for a special occasion, we look forward to welcoming you to Gran Esperanza.
        </p>
        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div>
            <p className="font-display text-xl font-semibold text-[var(--color-espresso)]">
              {publicContact.businessName}
            </p>
            <address className="mt-4 not-italic text-base leading-[1.7] text-[#676259]">
              {publicContact.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <p className="mt-4">
              <span className="text-sm font-semibold text-[var(--color-espresso)]">
                Contact Number:
              </span>{' '}
              <a href={publicContact.phoneTel} className="text-[var(--color-olive)] hover:underline">
                {publicContact.phoneDisplay}
              </a>
            </p>
            <p className="mt-2">
              <span className="text-sm font-semibold text-[var(--color-espresso)]">Facebook:</span>{' '}
              <a
                href={publicContact.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-olive)] hover:underline"
              >
                {publicContact.facebookUrl}
              </a>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={publicContact.mapsUrl} target="_blank" rel="noopener noreferrer">
                <Button type="button" className="w-full sm:w-auto">
                  Get Directions
                </Button>
              </a>
              <a href={publicContact.facebookUrl} target="_blank" rel="noopener noreferrer">
                <Button type="button" variant="secondary" className="w-full sm:w-auto">
                  Message Us on Facebook
                </Button>
              </a>
            </div>
          </div>
          <div className="overflow-hidden rounded-[6px] border border-[#E4E2DD]">
            <iframe
              title="Gran Esperanza location on Google Maps"
              src={publicContact.mapsEmbedUrl}
              loading="lazy"
              className="h-[320px] w-full sm:h-[400px]"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function AboutClosingCta() {
  const { ref, revealed } = useRevealOnScroll()

  return (
    <section ref={ref} className="relative isolate">
      <img
        src="/brand/about/cta-night.jpg"
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#29241F]/82" aria-hidden />
      <div
        className={cn(
          aboutContainer,
          aboutSection,
          'relative text-center text-white',
          revealClass(revealed),
        )}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)]">
          WE LOOK FORWARD TO WELCOMING YOU
        </p>
        <h2 className="mt-4 font-display text-[clamp(1.75rem,3.5vw,2.75rem)] font-semibold">
          Your Next Memorable Experience Awaits.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-[1.7] text-white/85 sm:text-lg">
          Take a moment for yourself, celebrate with the people who matter, or enjoy a comfortable
          stay. Whatever brings you here, Gran Esperanza welcomes you with genuine hospitality.
        </p>
        <div className="mt-10 flex flex-col flex-wrap justify-center gap-3 sm:flex-row">
          <BookJourneyButton journey="hotel">Book Your Stay</BookJourneyButton>
          <BookJourneyButton journey="salon" variant="secondary">
            Book an Appointment
          </BookJourneyButton>
          <BookJourneyButton journey="reception" variant="secondary">
            Plan Your Event
          </BookJourneyButton>
        </div>
      </div>
    </section>
  )
}