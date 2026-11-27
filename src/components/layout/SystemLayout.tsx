import { useAuth } from '@/auth/AuthContext'
import { AppLayout } from './AppLayout'
import { PublicLayout } from './PublicLayout'

/**
 * Shell for system pages (403 / 404 / offline).
 * Signed-in users keep the app chrome so a forbidden link does not dump them
 * back onto the marketing site; guests get the public chrome.
 */
export function SystemLayout() {
  const { isAuthenticated } = useAuth()
  const Shell = isAuthenticated ? AppLayout : PublicLayout
  return <Shell />
}
