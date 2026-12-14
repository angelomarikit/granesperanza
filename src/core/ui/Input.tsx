import type { InputHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

type Surface = 'default' | 'inverse'

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: string
  error?: string
  surface?: Surface
}

const labelSurface: Record<Surface, string> = {
  default: 'text-[var(--color-text)]',
  inverse: 'text-[var(--public-text,#f8fafc)]',
}

const inputSurface: Record<Surface, string> = {
  default:
    'border-[var(--color-border)] bg-white text-[var(--color-text)] placeholder:text-slate-400 focus-visible:ring-[var(--color-primary)]',
  inverse:
    'border-[var(--public-border,rgba(255,255,255,0.12))] bg-[var(--public-elevated,rgba(255,255,255,0.06))] text-[var(--public-text,#f8fafc)] placeholder:text-slate-400 focus-visible:ring-[var(--public-accent,#7dd3fc)]',
}

export function Input({
  className,
  label,
  hint,
  error,
  surface = 'default',
  id,
  ...props
}: Props) {
  const inputId = id ?? props.name
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className={cn('block text-sm font-medium', labelSurface[surface])}
      >
        {label}
      </label>
      <input
        id={inputId}
        className={cn(
          'w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2',
          inputSurface[surface],
          error && 'border-[var(--color-danger)]',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
        }
        {...props}
      />
      {hint && !error ? (
        <p
          id={`${inputId}-hint`}
          className={cn(
            'text-xs',
            surface === 'inverse'
              ? 'text-[var(--public-text-muted,#94a3b8)]'
              : 'text-[var(--color-text-muted)]',
          )}
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="text-xs text-[var(--color-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}