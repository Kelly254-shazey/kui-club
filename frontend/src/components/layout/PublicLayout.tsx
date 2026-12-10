import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Bookmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { Assistant } from '@/features/assistant/Assistant'
import { Button, IconButton } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/auth/AuthContext'
import { useUnreadCount } from '@/features/live/useUnreadCount'
import { useCommandPalette } from '@/components/ui/CommandPalette'
import { roleLabel } from '@/lib/capabilities'
import { cn } from '@/lib/cn'
import type { User as AppUser } from '@/data/types'
import { Footer } from './Footer'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/resources', label: 'Resources' },
  { to: '/projects', label: 'Projects' },
  { to: '/groups', label: 'Groups' },
  { to: '/events', label: 'Events' },
  { to: '/discord', label: 'Discord' },
]

export function PublicLayout() {
  const { user, isAuthenticated, signOut } = useAuth()
  const { openSearch } = useCommandPalette()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  const unread = useUnreadCount()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <div className="public-shell">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className="topbar">
        <div className="container-wide topbar-inner">
          <Link to="/" className="brand-link">
            <Logo size={44} decorative />
            <span className="sr-only">home</span>
          </Link>

          <nav className="topnav" aria-label="Primary">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('topnav-link', isActive && 'active')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <button type="button" className="search-trigger" onClick={openSearch}
            aria-label="Search ⌘K">
              <Search size={17} />
              <span className="search-trigger-text">Search</span>{' '}
              <span className="kbd">⌘K</span>
            </button>
            <ThemeToggle />
            {isAuthenticated && user ? (
              <>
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
                <div className="user-menu">
                  <UserMenu user={user} unread={unread} signOut={signOut} />
                </div>
              </>
            ) : (
              <>
                <Button variant="ghost" to="/signin" className="hide-mobile">
                  Sign in
                </Button>
                <Button to="/signup" size="sm">
                  Join the club
                </Button>
              </>
            )}
            <IconButton
              label={menuOpen ? 'Close menu' : 'Open menu'}
              className="show-mobile"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </IconButton>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="mobile-menu-head">
            <Logo size={40} />
            <IconButton label="Close menu" onClick={() => setMenuOpen(false)}>
              <X size={20} />
            </IconButton>
          </div>
          <nav className="mobile-nav" aria-label="Mobile primary">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cn('mobile-nav-link', isActive && 'active')}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
                <ArrowRight size={16} />
              </NavLink>
            ))}
            {isAuthenticated && (
              <>
                <NavLink
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => cn('mobile-nav-link', isActive && 'active')}
                >
                  Dashboard
                  <ArrowRight size={16} />
                </NavLink>
                <NavLink
                  to="/notifications"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => cn('mobile-nav-link', isActive && 'active')}
                >
                  Notifications
                  <ArrowRight size={16} />
                </NavLink>
              </>
            )}
          </nav>
          <div className="mobile-menu-foot">
            {isAuthenticated ? (
              <Button variant="outline" block onClick={signOut} icon={<LogOut size={16} />}>
                Sign out
              </Button>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                <Button to="/signup" block>
                  Join the club
                </Button>
                <Button to="/signin" variant="outline" block>
                  Sign in
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <main id="main" className="public-main">
        <Outlet />
      </main>
      <Footer />
      <Assistant />
    </div>
  )
}

function UserMenu({
  user,
  unread,
  signOut,
}: {
  user: AppUser
  unread: number
  signOut: () => void
}) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const isAdmin = user.roles.includes('admin') || user.roles.includes('super_admin')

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
          <Link to="/dashboard" className="dropdown-item" role="menuitem">
            <LayoutDashboard size={16} /> Dashboard
          </Link>
          <Link to="/notifications" className="dropdown-item" role="menuitem">
            <Bell size={16} /> Notifications
            {unread > 0 && <span className="badge badge-mint" style={{ marginLeft: 'auto' }}>{unread}</span>}
          </Link>
          <Link to="/profile" className="dropdown-item" role="menuitem">
            <User size={16} /> Profile
          </Link>
          <Link to="/membership" className="dropdown-item" role="menuitem">
            <Bookmark size={16} /> Membership
          </Link>
          <Link to="/settings" className="dropdown-item" role="menuitem">
            <Settings size={16} /> Settings
          </Link>
          {isAdmin && (
            <Link to="/admin" className="dropdown-item" role="menuitem">
              <Shield size={16} /> Admin console
            </Link>
          )}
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

