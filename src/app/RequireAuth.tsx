import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { useAuth } from '@/core/auth/AuthProvider'
import { ErrorState, LoadingState } from '@/core/ui/PageStates'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session, configured } = useAuth()
  const location = useLocation()

  if (!configured) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <ErrorState
          title="Supabase not configured"
          message="Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local for staff sign-in."
        />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <LoadingState />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}