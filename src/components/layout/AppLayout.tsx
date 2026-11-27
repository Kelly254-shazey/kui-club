import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Flag,
  FolderKanban,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  Search,
  Settings,
  Shield,
  User,
  Users,
  Video,
  X,
} from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { IconButton } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useCommandPalette } from '@/components/ui/CommandPalette'
import { useAuth } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'
import { roleLabel } from '@/lib/capabilities'
import type { User as AppUser } from '@/data/types'
import { Assistant } from '@/features/assistant/Assistant'

const NAV = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Learn',
    items: [
      { to: '/resources', label: 'Resources', icon: BookOpen },
      { to: '/projects', label: 'Projects', icon: FolderKanban },
      { to: '/ideas', label: 'Ideas', icon: Lightbulb },
      { to: '/questions', label: 'Q&A', icon: MessageCircle },
      { to: '/forums', label: 'Forums', icon: MessageSquareText },
    ],
  },
  {
    label: 'Community',
    items: [
      { to: '/groups', label: 'Groups', icon: Users },
      { to: '/events', label: 'Events', icon: Calendar },
      { to: '/discord', label: 'Discord', icon: Video },
    ],
  },
  {
    label: 'You',
    items: [
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/membership', label: 'Membership', icon: Bookmark },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/my/reports', label: 'My reports', icon: Flag },
    ],
  },
]

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/resources', label: 'Resources', icon: BookOpen },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/events', label: 'Events', icon: Calendar },
]

export function AppLayout() {
  const { user, signOut, can } = useAuth()
  const { openSearch } = useCommandPalette()
  const [drawer, setDrawer] = useState(false)
  const location = useLocation()

  const unread = 0

  useEffect(() => {
    setDrawer(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawer])

  const isAdmin = can('admin')

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <aside className="app-sidebar" aria-label="Primary">
        <div className="app-sidebar-head">
          <Link to="/">
            <Logo size={40} decorative />
            <span className="sr-only">KUI home</span>
          </Link>
        </div>

        <nav className="app-nav" aria-label="App navigation">
          {NAV.map((section) => (
            <div key={section.label} className="app-nav-section">
              <div className="app-nav-label">{section.label}</div>
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => cn('app-nav-link', isActive && 'active')}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span>{item.label}</span>
                    {item.to === '/notifications' && unread > 0 && (
                      <span className="app-nav-badge">{unread}</span>
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
          {isAdmin && (
            <div className="app-nav-section">
              <div className="app-nav-label">Administration</div>
              <NavLink to="/admin" className={({ isActive }) => cn('app-nav-link', isActive && 'active')}>
                <Shield size={17} strokeWidth={1.9} />
                <span>Admin console</span>
              </NavLink>
            </div>
          )}
        </nav>

      </aside>

      <div className="app-body">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <IconButton
              label="Open navigation"
              className="app-menu-btn"
              onClick={() => setDrawer(true)}
            >
              <Menu size={20} />
            </IconButton>
            <Link to="/" className="app-topbar-brand">
              <Logo size={32} showText={false} />
              <span className="app-topbar-word">KUI</span>
            </Link>
            <button type="button" className="search-trigger app-search" onClick={openSearch}>
              <Search size={16} />
              <span className="search-trigger-text">Search anything…</span>
              <span className="kbd">⌘K</span>
            </button>
          </div>
          <div className="app-topbar-right">
            <ThemeToggle />
            <Link to="/notifications" className="icon-btn-wrap">
              <span className="btn btn-icon btn-ghost" aria-hidden="true">
                <Bell size={18} />
              </span>
              <span className="sr-only">Notifications</span>
              {unread > 0 && (
                <span className="notif-dot" aria-hidden="true">
                  {unread}
                </span>
              )}
            </Link>
            <AppUserMenu user={user} signOut={signOut} />
          </div>
        </header>

        <main className="app-main" id="main">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => cn('bottom-nav-item', isActive && 'active')}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
        <button type="button" className="bottom-nav-item" onClick={() => setDrawer(true)}>
          <Menu size={19} />
          <span>More</span>
        </button>
      </nav>

      {drawer && (
        <div className="mobile-drawer-backdrop" onClick={() => setDrawer(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-head">
              <Logo size={34} />
              <IconButton label="Close menu" onClick={() => setDrawer(false)}>
                <X size={19} />
              </IconButton>
            </div>
            <nav className="mobile-drawer-nav">
              {NAV.map((section) => (
                <div key={section.label} className="app-nav-section">
                  <div className="app-nav-label">{section.label}</div>
                  {section.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => cn('app-nav-link', isActive && 'active')}
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                      </NavLink>
                    )
                  })}
                </div>
              ))}
              {isAdmin && (
                <NavLink to="/admin" className={({ isActive }) => cn('app-nav-link', isActive && 'active')}>
                  <Shield size={17} />
                  <span>Admin console</span>
                </NavLink>
              )}
            </nav>
            <div className="mobile-drawer-foot">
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

function AppUserMenu({
  user,
  signOut,
}: {
  user: AppUser | null
  signOut: () => void
}) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  if (!user) return null

  return (
    <div className="dropdown">
      <button
        type="button"
        className="user-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="avatar avatar-sm" style={{ background: 'linear-gradient(135deg,#2F63C8,#172D5E)' }}>
          {user.name
            .split(' ')
            .map((p) => p[0])
            .slice(0, 2)
            .join('')}
        </span>
        <span className="user-trigger-text">
          <span className="user-trigger-name">{user.name.split(' ')[0]}</span>
          <span className="user-trigger-role">{roleLabel(user)}</span>
        </span>
      </button>
      {open && (
        <div className="dropdown-menu user-dropdown" role="menu" onClick={() => setOpen(false)}>
          <div className="user-dropdown-head">
            <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{user.name}</div>
            <div className="dim" style={{ fontSize: '0.84rem' }}>
              {user.email}
            </div>
          </div>
          <div className="dropdown-divider" />
          <Link to="/profile" className="dropdown-item" role="menuitem">
            <User size={16} /> Profile
          </Link>
          <Link to="/membership" className="dropdown-item" role="menuitem">
            <Bookmark size={16} /> Membership
          </Link>
          <Link to="/settings" className="dropdown-item" role="menuitem">
            <Settings size={16} /> Settings
          </Link>
          <div className="dropdown-divider" />
          <div className="dropdown-divider" />
          <button
            type="button"
            className="dropdown-item"
            role="menuitem"
            data-danger="true"
            onClick={() => {
              signOut()
              navigate('/')
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}
