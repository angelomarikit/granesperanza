import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  className?: string
}

export function SlideDrawer({ open, title, subtitle, onClose, children, className }: Props) {
  if (!open) return null

  return (
  <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--color-espresso)]/35 backdrop-blur-[2px]"
        aria-label="Close panel"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative flex h-full w-full max-w-md flex-col border-l border-[var(--color-border)] bg-[var(--color-ivory)] shadow-2xl',
          className,
        )}
      >
        <header className="flex items-start gap-3 border-b border-[var(--color-border)] px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold text-[var(--color-espresso)]">{title}</h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[var(--color-text-muted)] hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  )
}