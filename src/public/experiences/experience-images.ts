import { experienceTracks } from '@/public/content/experience-gallery'

const HERO_WIDTHS = [1920, 2560] as const

export function imagesFor(id: 'salon' | 'reception' | 'hotel') {
  return experienceTracks.find((t) => t.id === id)?.images ?? []
}

/** Full-bleed hero assets (generated via npm run brand:experience-heroes). */
export function heroImageFor(id: 'salon' | 'reception' | 'hotel') {
  const base = `/brand/experience/${id}`
  return {
    src: `${base}/hero-2560.webp`,
    srcSet: HERO_WIDTHS.map((w) => `${base}/hero-${w}.webp ${w}w`).join(', '),
    jpegFallback: `${base}/hero.jpg`,
  }
}

export function galleryAlts(business: string, count: number, urls: string[]) {
  return urls.slice(0, count).map((src, i) => ({
    src,
    alt: `${business} at Gran Esperanza — photo ${i + 1}`,
  }))
}