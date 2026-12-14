import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  actions,
  className,
  display = 'sans',
}: {
  title: string
  description?: string
  actions?: ReactNode
  className?: string
  display?: 'sans' | 'serif'
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-b border-[var(--color-border)] pb-6 sm:flex-row sm:items-start sm:justify-between',
        className,
      )}
    >
      <div className="space-y-1">
        <h1
          className={cn(
            'text-2xl font-semibold tracking-tight text-[var(--color-espresso)] sm:text-3xl',
            display === 'serif' && 'font-display',
          )}
        >
          {title}
        </h1>
        {description ? (
          <p className="max-w-3xl text-sm text-[var(--color-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}