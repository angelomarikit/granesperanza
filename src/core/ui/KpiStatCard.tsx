import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export function KpiStatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  trend,
  className,
}: {
  label: string
  value: string
  sublabel?: string
  icon?: LucideIcon
  trend?: { text: string; positive?: boolean }
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 shadow-sm',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          {label}
        </p>
        {Icon ? (
          <Icon className="h-5 w-5 shrink-0 text-[var(--color-champagne)]" aria-hidden />
        ) : null}
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--color-espresso)]">
        {value}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {trend ? (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 font-medium',
              trend.positive
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-800',
            )}
          >
            {trend.text}
          </span>
        ) : null}
        {sublabel ? (
          <span className="text-[var(--color-text-muted)]">{sublabel}</span>
        ) : null}
      </div>
    </div>
  )
}