import { Building2, Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { useWorkspace } from '@/core/scope/WorkspaceProvider'
import { divisionLabel } from '@/lib/division-label'
import { cn } from '@/lib/utils'

export function WorkspaceSwitcher({ className }: { className?: string }) {
  const { branches, activeBranch, loading, error, setActiveBranchId } = useWorkspace()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (loading) {
    return (
      <p className={cn('text-sm text-[var(--color-text-muted)]', className)}>Loading workspace…</p>
    )
  }

  if (error) {
    return <p className={cn('text-sm text-[var(--color-danger)]', className)}>{error}</p>
  }

  if (branches.length === 0) {
    return (
      <p className={cn('text-sm text-[var(--color-text-muted)]', className)}>
        No branch access assigned. Contact an administrator.
      </p>
    )
  }

  const single = branches.length === 1

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <p className="mb-1.5 text-xs font-medium text-[var(--color-text-muted)]">Workspace</p>
      <button
        type="button"
        disabled={single}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        onClick={() => !single && setOpen((v) => !v)}
        className={cn(
          'inline-flex w-full min-w-[12rem] items-center gap-2.5 rounded-[10px] border border-[var(--color-border)] bg-white px-3 py-2.5 text-left shadow-sm transition-colors',
          !single && 'hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-ivory)]',
          single && 'cursor-default opacity-95',
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[var(--hotel-gold-light,var(--color-ivory))] text-[var(--color-primary)]">
          <Building2 className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[var(--color-espresso)]">
            {activeBranch?.name ?? 'Select branch'}
          </span>
          <span className="block truncate text-xs text-[var(--color-text-muted)]">
            {activeBranch ? divisionLabel(activeBranch.division) : 'Branch scope'}
          </span>
        </span>
        {!single ? (
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition', open && 'rotate-180')}
            aria-hidden
          />
        ) : null}
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Switch workspace branch"
          className="absolute right-0 z-50 mt-2 max-h-[min(18rem,50dvh)] w-full min-w-[16rem] overflow-y-auto rounded-[10px] border border-[var(--color-border)] bg-white p-1.5 shadow-lg sm:w-[18rem]"
        >
          {branches.map((branch) => {
            const selected = branch.id === activeBranch?.id
            return (
              <li key={branch.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveBranchId(branch.id)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors',
                    selected
                      ? 'bg-[var(--hotel-gold-light,var(--color-ivory))] text-[var(--color-espresso)]'
                      : 'hover:bg-[var(--color-ivory)]',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{branch.name}</span>
                    <span className="block text-xs text-[var(--color-text-muted)]">
                      {divisionLabel(branch.division)}
                    </span>
                  </span>
                  {selected ? (
                    <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}

      <p className="mt-1.5 text-[11px] leading-snug text-[var(--color-text-muted)]">
        {single
          ? 'You have access to this branch only.'
          : 'Tap to switch branch — data and actions follow your selection.'}
      </p>
    </div>
  )
}