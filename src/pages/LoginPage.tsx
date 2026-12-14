import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '@/core/auth/AuthProvider'
import { BrandLogo } from '@/core/brand/BrandLogo'
import { Button } from '@/core/ui/Button'
import { ErrorState } from '@/core/ui/PageStates'
import { Input } from '@/core/ui/Input'
import { appConfig } from '@/lib/app-config'

export function LoginPage() {
  const { configured, loading, session, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/internal'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const result = await signIn(email, password)
    setSubmitting(false)
    if (result.error) {
      setError(result.error)
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7F6F2] lg:flex-row">
      <div className="relative flex min-h-[min(42vh,20rem)] flex-col justify-end overflow-hidden lg:min-h-dvh lg:w-[min(42%,28rem)] lg:shrink-0 xl:w-[32rem]">
        <img
          src="/brand/hero.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1612] via-[#29241f]/75 to-[#29241f]/35" />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B69B72]/20 via-transparent to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#B69B72]/85 to-transparent"
          aria-hidden
        />
        <div className="relative px-6 pb-8 pt-6 sm:px-10 sm:pb-10 lg:px-10 lg:pb-12">
          <BrandLogo unlinked size="login" className="brightness-110 drop-shadow-md" />
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#B69B72]">
            Staff workspace
          </p>
          <p className="mt-2 max-w-xs font-display text-xl font-semibold leading-snug text-white sm:text-2xl">
            {appConfig.brandName}
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/78">
            Salon, events, and hotel operations — sign in to open POS, catalog, and branch tools.
          </p>
        </div>
      </div>

      <div
        data-theme="public"
        className="login-panel relative flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 sm:py-12"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgb(182_155_114/0.12),transparent_60%)]" />

        <div className="relative w-full max-w-md">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--color-champagne)] sm:text-left">
            Secure access
          </p>
          <h1 className="mt-2 text-center font-display text-[clamp(1.75rem,4vw,2.25rem)] font-semibold text-[var(--color-espresso)] sm:text-left">
            Staff sign in
          </h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-[var(--color-text-muted)] sm:text-left">
            Use your work email and password issued by your administrator.
          </p>

          <Link
            to="/"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-[var(--color-champagne-muted)] transition hover:text-[var(--color-espresso)] sm:justify-start"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
            Public booking site
          </Link>

          {!configured ? (
            <div className="mt-8 rounded-[6px] border border-[#E4E2DD] bg-white p-6 shadow-sm">
              <ErrorState
                title="Supabase not configured"
                message="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local."
              />
            </div>
          ) : (
            <form
              className="mt-8 rounded-[6px] border border-[#E4E2DD] bg-white p-6 shadow-[0_12px_40px_-16px_rgba(41,36,31,0.18)] sm:p-8"
              onSubmit={(e) => void onSubmit(e)}
            >
              <div className="space-y-5">
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error ? (
                <div className="mt-4">
                  <ErrorState message={error} />
                </div>
              ) : null}
              <Button type="submit" disabled={submitting || loading} className="mt-6 w-full">
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          )}

          <p className="mt-8 text-center text-xs leading-relaxed text-[var(--color-text-muted)] sm:text-left">
            Need access? Contact your Gran Esperanza administrator to be invited to a branch.
          </p>
        </div>
      </div>
    </div>
  )
}