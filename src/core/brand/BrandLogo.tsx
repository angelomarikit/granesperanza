import { Link } from 'react-router-dom'

import { appConfig } from '@/lib/app-config'
import { cn } from '@/lib/utils'

const LOGO_WEBP = '/brand/logo.webp'
const LOGO_PNG = '/brand/logo.png'
const LOGO_ICON = '/brand/logo-icon.png'

const sizeClass = {
  nav: 'h-[3.75rem] w-[3.75rem] sm:h-[4.75rem] sm:w-[4.75rem]',
  footer: 'h-16 w-16 sm:h-[5.25rem] sm:w-[5.25rem]',
  sidebar: 'h-12 w-12',
  login: 'h-[4.5rem] w-[4.5rem] sm:h-20 sm:w-20',
  icon: 'h-11 w-11',
} as const

type BrandLogoProps = {
  linkTo?: string
  /** Decorative mark only (no navigation wrapper). */
  unlinked?: boolean
  size?: keyof typeof sizeClass
  className?: string
  iconOnly?: boolean
}

export function BrandLogo({
  linkTo = '/',
  unlinked = false,
  size = 'nav',
  className,
  iconOnly = false,
}: BrandLogoProps) {
  const alt = `${appConfig.brandName} — ${appConfig.brandTagline}`

  const img = (
    <picture>
      <source srcSet={iconOnly ? LOGO_ICON : LOGO_WEBP} type="image/webp" />
      <img
        src={iconOnly ? LOGO_ICON : LOGO_PNG}
        alt={alt}
        width={iconOnly ? 64 : 958}
        height={iconOnly ? 64 : 958}
        className={cn(
          'object-contain',
          iconOnly ? sizeClass.icon : sizeClass[size],
          className,
        )}
        decoding="async"
      />
    </picture>
  )

  if (unlinked) {
    return <span className="inline-flex shrink-0">{img}</span>
  }

  return (
    <Link
      to={linkTo}
      className="inline-flex shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-olive)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-ivory)]"
    >
      {img}
    </Link>
  )
}