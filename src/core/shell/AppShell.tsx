import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'

import { useAuth } from '@/core/auth/AuthProvider'
import { useWorkspace } from '@/core/scope/WorkspaceProvider'
import { MobileNavProvider, useMobileNav } from '@/core/shell/MobileNavProvider'
import { Sidebar } from '@/core/shell/Sidebar'
import { SkipLink } from '@/core/shell/SkipLink'
import { WorkspaceSwitcher } from '@/core/shell/WorkspaceSwitcher'
import { Badge } from '@/core/ui/Badge'
import { Button } from '@/core/ui/Button'
import { divisionLabel } from '@/lib/division-label'
import { cn } from '@/lib/utils'

function AppShellFrame() {
  const { signOut, user } = useAuth()
  const { activeBranch, error: workspaceError, loading: workspaceLoading } = useWorkspace()
  const { open, setOpen, toggle } = useMobileNav()

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  const workspaceTheme =
    activeBranch?.division === 'hotel' ? 'hotel' : undefined

  return (
    <div
      data-workspace-theme={workspaceTheme}
      className="flex min-h-dvh w-full bg-[var(--color-ivory)]"
    >
      <SkipLink />
      <div className="hidden h-dvh md:flex">
        <Sidebar />
      </div>
      {open ? (
        <div
          className="fixed inset-0 z-40 bg-[var(--color-espresso)]/40 md:hidden"
          role="presentation"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-50 h-dvh transform transition-transform duration-200 md:hidden',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <Sidebar onNavigate={() => setOpen(false)} className="shadow-xl" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-[var(--color-border)] bg-[var(--color-ivory)] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--color-border)] md:hidden"
                aria-expanded={open}
                aria-label="Menu"
                onClick={toggle}
              >
                <span className="block h-0.5 w-5 bg-[var(--color-espresso)] shadow-[0_6px_0_var(--color-espresso),0_-6px_0_var(--color-espresso)]" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-semibold text-[var(--color-espresso)] sm:text-2xl">
                    {activeBranch ? divisionLabel(activeBranch.division) : 'Workspace'}
                  </h1>
                  {activeBranch ? (
                    <Badge className="border border-[var(--color-border)] bg-white text-[var(--color-primary)]">
                      {activeBranch.name}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Gran Esperanza OS · branch-scoped operations
                </p>
                {workspaceError ? (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">{workspaceError}</p>
                ) : null}
                {!workspaceLoading && !workspaceError && !activeBranch ? (
                  <p className="mt-1 text-xs text-[var(--color-danger)]">
                    No branch access assigned. Contact an administrator or sign out and back in after
                    access is granted.
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex w-full min-w-0 flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <WorkspaceSwitcher className="w-full sm:w-auto sm:min-w-[14rem]" />
              <button
                type="button"
                className="relative rounded-[10px] border border-[var(--color-border)] p-2.5 text-[var(--color-text-muted)] hover:bg-[var(--color-ivory)]"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--color-primary)]" />
              </button>
              <div className="flex w-full items-center gap-3 sm:w-auto">
                <span className="hidden max-w-[12rem] truncate text-sm text-[var(--color-text-muted)] sm:inline">
                  {user?.email}
                </span>
                <Button
                  variant="secondary"
                  className="w-full sm:w-auto"
                  onClick={() => void signOut()}
                >
                  Sign out
                </Button>
              </div>
            </div>
          </div>
        </header>
        <main
          id="main-content"
          className="flex-1 p-[var(--content-padding)]"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export function AppShell() {
  return (
    <MobileNavProvider>
      <AppShellFrame />
    </MobileNavProvider>
  )
}