import { useEffect, useRef, type ReactNode } from 'react'

import { Button } from '@/core/ui/Button'
import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  title: string
  description?: string
  children?: ReactNode
  confirmLabel?: string
  onConfirm?: () => void
  onClose: () => void
  wide?: boolean
  closeLabel?: string
  busy?: boolean
}

export function Dialog({
  open,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  onConfirm,
  onClose,
  wide = false,
  closeLabel = 'Cancel',
  busy = false,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={cn(
        wide
          ? 'm-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto rounded-xl border border-[var(--color-border)] bg-white p-0 shadow-lg backdrop:bg-black/40'
          : 'w-[min(100%,28rem)] max-w-lg rounded-xl border border-[var(--color-border)] bg-white p-0 shadow-lg backdrop:bg-black/40',
      )}
      onClose={(e) => {
        e.stopPropagation()
        onClose()
      }}
      onCancel={(e) => {
        if (busy) e.preventDefault()
      }}
    >
      <div className={cn('flex flex-col gap-4 p-6', wide && 'p-4 sm:p-6')}>
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text)]">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">{description}</p>
          ) : null}
        </div>
        {children}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {closeLabel}
          </Button>
          {onConfirm ? (
            <Button
              type="button"
              onClick={() => {
                onConfirm()
                onClose()
              }}
            >
              {confirmLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </dialog>
  )
}