import type { SelectHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

type Option = { value: string; label: string; disabled?: boolean }

type Surface = 'default' | 'inverse'

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  options: Option[]
  hint?: string
  surface?: Surface
}

export function Select({
  className,
  label,
  options,
  hint,
  surface = 'default',
  id,
  ...props
}: Props) {
  const selectId = id ?? props.name
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={selectId}
        className={cn(
          'block text-sm font-medium',
          surface === 'inverse'
            ? 'text-[var(--public-text,#f8fafc)]'
            : 'text-[var(--color-text)]',
        )}
      >
        {label}
      </label>
      <select
        id={selectId}
        className={cn(
          'w-full rounded-lg border px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2',
          surface === 'inverse'
            ? 'border-[var(--public-border,rgba(255,255,255,0.12))] bg-[var(--public-elevated,rgba(255,255,255,0.06))] text-[var(--public-text,#f8fafc)] focus-visible:ring-[var(--public-accent,#7dd3fc)]'
            : 'border-[var(--color-border)] bg-white text-[var(--color-text)] focus-visible:ring-[var(--color-primary)]',
          className,
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint ? (
        <p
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
    </div>
  )
}