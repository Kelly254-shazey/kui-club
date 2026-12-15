import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UNAUTHORIZED_EVENT, clearAccessToken, getAccessToken, http, setAccessToken } from '@/api/http'
import { notify } from '@/components/ui/toastBus'
import type { Capability, Role, User } from '@/data/types'
import { isMember as checkMember } from '@/lib/capabilities'

export interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isMember: boolean
  can: (capability: Capability, resource?: { owner?: string }) => boolean
  /** People can sign in with an email or a registration number. */
  signIn: (identifier: string, password: string) => Promise<{ ok: boolean; home: string; message?: string }>
  signOut: () => void
}
interface LoginData {
  data: { access_token: string; user: { user_id: number; registration_no: string; email: string; first_name: string; last_name: string; display_name: string | null; account_status: string } }
}
interface AccessData { data: { roles: { role_key: string }[]; permissions: { permission_key: string }[] } }
const roles: Role[] = ['student', 'trusted_contributor', 'group_leader', 'moderator', 'admin', 'super_admin']
export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [permissions, setPermissions] = useState<string[]>([])
  const queryClient = useQueryClient()

  const clearSession = useCallback(() => {
    clearAccessToken()
    setUser(null)
    setPermissions([])
    queryClient.clear()
  }, [queryClient])

  const signIn = useCallback(async (identifier: string, password: string) => {
    try {
      const result = await http.post<LoginData>('/auth/login', { identifier, password })
      if (!result.data?.access_token || !result.data.user) throw new Error('The server returned an invalid login response.')
      setAccessToken(result.data.access_token)
      const access = await http.get<AccessData>('/rbac/my-access')
      if (!Array.isArray(access.data?.roles) || !Array.isArray(access.data?.permissions)) throw new Error('The server did not return your access permissions.')
      const u = result.data.user
      const current: User = {
        id: String(u.user_id), name: u.display_name || [u.first_name, u.last_name].filter(Boolean).join(' '),
        email: u.email, regNo: u.registration_no || '', department: '', year: '',
        roles: access.data.roles.map(r => r.role_key).filter((role): role is Role => roles.includes(role as Role)),
        accountStatus: u.account_status === 'active' ? 'active' : 'unverified',
        membership: 'none', skills: [], bio: '', joinedAt: '',
      }
      queryClient.clear()
      setPermissions(access.data.permissions.map(p => p.permission_key))
      setUser(current)
      return { ok: true, home: access.data.permissions.some(p => p.permission_key === 'users.manage') ? '/admin' : '/dashboard' }
    } catch (error) {
      // Revoke a token issued before a failed access lookup when possible.
      if (getAccessToken()) void http.post('/auth/logout').catch(() => {})
      clearSession()
      return { ok: false, home: '/', message: error instanceof Error ? error.message : 'Unable to sign in.' }
    }
  }, [clearSession, queryClient])

  const signOut = useCallback(() => {
    // Start revocation while the token is still in memory; clear private data immediately.
    void http.post('/auth/logout').catch(() => notify('error', 'Sign out could not be confirmed', 'Your local session was cleared, but the server token may still be active.'))
    clearSession()
  }, [clearSession])

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, clearSession)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, clearSession)
  }, [clearSession])

  const canUser = useCallback((capability: Capability, _resource?: { owner?: string }) => {
    if (!user || user.accountStatus !== 'active') return false
    const has = (key: string) => permissions.includes(key)
    switch (capability) {
      case 'admin': return has('users.manage')
      case 'moderate': return has('moderation.review')
      case 'review_resource': return has('resources.review')
      case 'publish_resource': return has('resources.publish_trusted')
      case 'manage_groups': return has('groups.manage_any') || has('groups.manage_own')
      case 'upload_resource': return has('resources.upload') && has('content.publish_own')
      case 'edit_own_project': return has('projects.manage_own')
      case 'comment': return has('forum.create')
      case 'rate': return has('projects.rate')
      case 'premium_content': return false // Membership status is not available yet.
      default: return false
    }
  }, [user, permissions])

  const value = useMemo(() => ({ user, isAuthenticated: Boolean(user), isMember: checkMember(user), can: canUser, signIn, signOut }), [user, canUser, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

/* ---------------- Theme ---------------- */
interface ThemeContextValue {
  theme: 'dark' | 'light'
  toggleTheme: () => void
}
const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem('kui-theme')
      // Dark is the default. A stored 'light' is the only thing that turns
      // it off, so a first visit and a cleared storage both land on dark.
      return stored === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.colorScheme = theme
    document.body.dataset.theme = theme
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'light' ? '#f5f6f7' : '#071f2b'
    try {
      localStorage.setItem('kui-theme', theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
