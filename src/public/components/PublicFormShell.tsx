import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PublicFormShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="mx-auto max-w-xl px-6 py-10 sm:py-12">
      <Link
        to="/"
        className="text-sm font-medium text-[var(--color-olive)] hover:underline"
      >
        ← All booking options
      </Link>
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-[var(--color-espresso)]">
        {title}
      </h1>
      <p className="mt-3 leading-relaxed text-[var(--public-text-muted)]">{description}</p>
      <div className="mt-8 rounded-[10px] border border-[var(--public-border)] bg-[var(--color-white)] p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </section>
  )
}