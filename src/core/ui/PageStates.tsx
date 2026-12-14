import { Button } from '@/core/ui/Button'

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <div
      className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--color-border)] bg-white p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <LoadingDots />
      <p className="text-sm text-[var(--color-text-muted)]">{message}</p>
    </div>
  )
}

function LoadingDots() {
  return (
    <span className="inline-flex gap-1" aria-hidden>
      <span className="h-2 w-2 animate-pulse rounded-full bg-slate-400" />
      <span className="h-2 w-2 animate-pulse rounded-full bg-slate-400 [animation-delay:120ms]" />
      <span className="h-2 w-2 animate-pulse rounded-full bg-slate-400 [animation-delay:240ms]" />
    </span>
  )
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-8 text-center">
      <h3 className="text-base font-semibold text-[var(--color-text)]">{title}</h3>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">{description}</p>
      {actionLabel && onAction ? (
        <Button className="mt-4" variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string
  message: string
  onRetry?: () => void
}) {
  return (
    <div
      className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900"
      role="alert"
    >
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm">{message}</p>
      {onRetry ? (
        <Button className="mt-4" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
