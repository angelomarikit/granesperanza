import { useEffect } from 'react'

type Props = {
  title: string
  description: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  canonicalPath?: string
}

function upsertMeta(name: string, content: string, property = false) {
  const attr = property ? 'property' : 'name'
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.content = content
}

export function PublicPageMeta({
  title,
  description,
  ogTitle,
  ogDescription,
  ogImage = '/brand/about/hero-day-facade.jpg',
  canonicalPath,
}: Props) {
  useEffect(() => {
    document.title = title
    upsertMeta('description', description)
    upsertMeta('og:title', ogTitle ?? title, true)
    upsertMeta('og:description', ogDescription ?? description, true)
    upsertMeta('og:type', 'website', true)
    upsertMeta('og:image', ogImage, true)
    upsertMeta('twitter:card', 'summary_large_image')
    upsertMeta('twitter:title', ogTitle ?? title)
    upsertMeta('twitter:description', ogDescription ?? description)

    if (canonicalPath) {
      const href = `${window.location.origin}${canonicalPath}`
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
      if (!link) {
        link = document.createElement('link')
        link.rel = 'canonical'
        document.head.appendChild(link)
      }
      link.href = href
    }
  }, [title, description, ogTitle, ogDescription, ogImage, canonicalPath])

  return null
}