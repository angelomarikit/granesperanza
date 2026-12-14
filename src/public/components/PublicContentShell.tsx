import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  eyebrow?: string
  title: string
  lead?: string
  children: ReactNode
}

export function PublicContentShell({ eyebrow, title, lead, children }: Props) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-14 md:px-8 md:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--color-champagne)]">
        {eyebrow ?? 'Gran Esperanza'}
      </p>
      <h1 className="mt-3 font-display text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-tight text-[var(--color-espresso)]">
        {title}
      </h1>
      {lead ? (
        <p className="mt-5 text-lg leading-relaxed text-[var(--public-text-muted)]">{lead}</p>
      ) : null}
      <div className="prose-public mt-10 space-y-6 text-[var(--public-text-muted)]">{children}</div>
      <p className="mt-12 border-t border-[var(--public-border)] pt-8 text-sm">
        <Link to="/" className="font-medium text-[var(--color-olive)] hover:underline">
          ← Back to home
        </Link>
      </p>
    </article>
  )
}