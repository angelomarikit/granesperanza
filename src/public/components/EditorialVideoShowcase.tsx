import {
  Maximize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/core/ui/Button'
import { BookNowButton } from '@/public/booking/BookNowButton'
import { cn } from '@/lib/utils'

const VIDEO_SRC = '/brand/showcase.mp4'
const POSTER_WEBP = '/brand/showcase-poster.webp'

export function EditorialVideoShowcase() {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [visible, setVisible] = useState(false)
  const [revealed, setRevealed] = useState(false)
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
        if (entry.isIntersecting) {
          setRevealed(true)
          setShouldLoad(true)
        }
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
    if (video.paused) {
      void video.play().then(() => setPlaying(true))
    } else {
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
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      void video.requestFullscreen()
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className={cn(
        'bg-[#F7F6F2] transition-all duration-700 ease-out motion-reduce:transition-none',
        revealed ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
        reduceMotion && 'translate-y-0 opacity-100',
      )}
      aria-labelledby="editorial-showcase-heading"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-16 md:px-8 lg:grid lg:grid-cols-[minmax(0,13fr)_minmax(0,7fr)] lg:items-center lg:gap-16 lg:py-24">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-[0.28em] text-[var(--color-champagne)]">
            DISCOVER GRAN ESPERANZA
          </p>
          <h2
            id="editorial-showcase-heading"
            className="mt-4 font-display text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-tight text-[var(--color-espresso)]"
          >
            More than a destination.
          </h2>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--public-text-muted)]">
            Discover a space where beauty, wellness and genuine hospitality come together. Take a
            closer look at Gran Esperanza and experience the spaces designed for relaxation,
            celebration and memorable stays.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a href="/#booking-options">
              <Button variant="secondary" className="w-full sm:w-auto">
                Explore Our Experiences
              </Button>
            </a>
            <BookNowButton className="w-full sm:w-auto">Book an Appointment</BookNowButton>
          </div>
        </div>

        <div className="flex flex-col items-center lg:items-end">
          <div
            className="w-full max-w-[380px] overflow-hidden rounded-[10px] bg-[var(--color-espresso)] shadow-[0_24px_48px_-12px_rgba(41,36,31,0.28)]"
            style={{ aspectRatio: '9 / 16' }}
          >
            <video
              ref={videoRef}
              className="h-full w-full object-contain"
              poster={POSTER_WEBP}
              preload="none"
              playsInline
              muted
              loop
              aria-label="Gran Esperanza property showcase"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            >
              {shouldLoad ? <source src={VIDEO_SRC} type="video/mp4" /> : null}
            </video>
          </div>
          <div
            className="mt-4 flex w-full max-w-[380px] flex-wrap justify-center gap-2 lg:justify-end"
            role="group"
            aria-label="Video controls"
          >
            <VideoControlButton
              label={playing ? 'Pause video' : 'Play video'}
              onClick={togglePlay}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </VideoControlButton>
            <VideoControlButton
              label={muted ? 'Unmute video' : 'Mute video'}
              onClick={toggleMute}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </VideoControlButton>
            <VideoControlButton label="Enter fullscreen" onClick={toggleFullscreen}>
              <Maximize className="h-4 w-4" />
            </VideoControlButton>
          </div>
        </div>
      </div>
    </section>
  )
}

function VideoControlButton({
  children,
  label,
  onClick,
}: {
  children: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-white px-4 py-2.5 text-[var(--color-espresso)] shadow-sm transition-colors hover:bg-[var(--color-ivory)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-olive)]"
    >
      {children}
    </button>
  )
}