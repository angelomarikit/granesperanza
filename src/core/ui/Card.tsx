import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export function Card({
  children,
  className,
  padding = 'default',
}: {
  children: ReactNode
  className?: string
  padding?: 'none' | 'default' | 'lg'
}) {
  return (
    <div
      className={cn(
        'rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-sm',
        padding === 'default' && 'p-6',
        padding === 'lg' && 'p-8',
        className,
      )}
    >
      {children}
    </div>
  )
}