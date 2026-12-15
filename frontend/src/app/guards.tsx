import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'

/**
 * Route guards shape navigation only. The server still checks every action.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />
  }
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { can } = useAuth()
  if (!can('admin')) {
    return <Navigate to="/403" replace />
  }
  return <>{children}</>
}

export function RequireModerator({ children }: { children: ReactNode }) {
  const { can } = useAuth()
  if (!can('moderate')) {
    return <Navigate to="/403" replace />
  }
  return <>{children}</>
}

/** Leaders and admins both reach moderation; the server decides the rest. */
export function RequireStaff({ children }: { children: ReactNode }) {
  const { can } = useAuth()
  if (!can('admin') && !can('moderate')) {
    return <Navigate to="/403" replace />
  }
  return <>{children}</>
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated, can } = useAuth()
  if (isAuthenticated) {
    return <Navigate to={can('admin') ? '/admin' : '/dashboard'} replace />
  }
  return <>{children}</>
}
