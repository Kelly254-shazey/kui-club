import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CreditCard,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { IconButton } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'
import { Assistant } from '@/features/assistant/Assistant'

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users & roles', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/events', label: 'Events', icon: CalendarDays },
  { to: '/admin/reports', label: 'Reports & appeals', icon: ShieldCheck },
  { to: '/moderation', label: 'Moderation queue', icon: Gavel },
  { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

export function AdminLayout() {
  const { user, signOut } = useAuth()
  const [drawer, setDrawer] = useState(false)

  // The admin sidebar disappears below 900px, so the drawer below is the only
  // way to reach Users, Payments, Events, Reports, Moderation, Audit or
  // Settings on a phone. Lock the page behind it, like the app shell does.
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawer])

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin">
        <div className="admin-sidebar-head">
          <Logo size={38} />
          <span className="admin-chip">
            <ShieldCheck size={12} /> ADMIN
          </span>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('admin-nav-link', isActive && 'active')}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
        <div className="admin-sidebar-foot">
          <Link to="/dashboard" className="admin-back">
            <ArrowLeft size={15} /> Back to platform
          </Link>
          <div className="admin-user">
            <span className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg,#E3B140,#C08F26)' }}>
              {user?.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')}
            </span>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>{user?.name}</div>
              <div className="dim" style={{ fontSize: '0.8rem' }}>
                {user?.roles.includes('super_admin') ? 'Super admin' : 'Administrator'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="admin-body">
        <header className="admin-topbar">
          <div className="admin-topbar-lead">
            <IconButton
              label="Open admin menu"
              className="admin-menu-btn"
              onClick={() => setDrawer(true)}
            >
              <Menu size={19} />
            </IconButton>
            <BarChart3 size={17} className="dim" />
            <span className="admin-topbar-title">
              KUI Club operations · read-only audit data
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThemeToggle />
            <Link to="/dashboard" className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} /> Platform
            </Link>
          </div>
        </header>
        <main className="admin-main" id="main">
          <Outlet />
        </main>
      </div>
      {drawer && (
        <div className="mobile-drawer-backdrop" onClick={() => setDrawer(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-head">
              <Logo size={34} />
              <IconButton label="Close admin menu" onClick={() => setDrawer(false)}>
                <X size={19} />
              </IconButton>
            </div>
            <nav className="mobile-drawer-nav" aria-label="Admin navigation">
              <div className="app-nav-section">
                <div className="app-nav-label">Admin console</div>
                {NAV.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setDrawer(false)}
                      className={({ isActive }) => cn('app-nav-link', isActive && 'active')}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            </nav>
            <div className="mobile-drawer-foot">
              <Link
                to="/dashboard"
                className="dropdown-item"
                onClick={() => setDrawer(false)}
              >
                <ArrowLeft size={16} /> Back to platform
              </Link>
              <button type="button" className="dropdown-item" onClick={signOut}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}
      <Assistant />
    </div>
  )
}
