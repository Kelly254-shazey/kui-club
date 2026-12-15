import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  FileText,
  FolderKanban,
  Search,
  Sparkles,
  Users,
  Video,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { AuthContext } from '@/auth/AuthContext'

interface PaletteContextValue {
  openSearch: () => void
}

const PaletteContext = createContext<PaletteContextValue | null>(null)

export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const openSearch = useCallback(() => setOpen(true), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((v) => !v)
      }
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((event.target as HTMLElement).tagName)) {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <PaletteContext.Provider value={{ openSearch }}>
      {children}
      {open && <Palette onClose={() => setOpen(false)} />}
    </PaletteContext.Provider>
  )
}

export function useCommandPalette() {
  const ctx = useContext(PaletteContext)
  if (!ctx) throw new Error('useCommandPalette must be used inside CommandPaletteProvider')
  return ctx
}

interface ResultItem {
  key: string
  href: string
  title: string
  subtitle?: string
  group: string
  icon: ReactNode
  signedIn?: boolean
  admin?: boolean
}

const QUICK_LINKS: ResultItem[] = [
  { key: 'q1', href: '/dashboard', title: 'Dashboard', subtitle: 'Your shortcuts', group: 'Your space', icon: <Sparkles size={17} />, signedIn: true },
  { key: 'q2', href: '/resources', title: 'Academic resources', subtitle: 'Notes, past papers and tutorials', group: 'Explore', icon: <FileText size={17} /> },
  { key: 'q3', href: '/projects', title: 'Student projects', subtitle: 'What members have built', group: 'Explore', icon: <FolderKanban size={17} /> },
  { key: 'q4', href: '/ideas', title: 'Project ideas', subtitle: 'Find a team to build with', group: 'Explore', icon: <Sparkles size={17} /> },
  { key: 'q5', href: '/groups', title: 'Coding groups', subtitle: 'Small teams around a shared interest', group: 'Explore', icon: <Users size={17} /> },
  { key: 'q6', href: '/events', title: 'Events', subtitle: 'Workshops, meetups and coding nights', group: 'Explore', icon: <Video size={17} /> },
  { key: 'q7', href: '/forums', title: 'Forums', subtitle: 'Ask a question or join a discussion', group: 'Explore', icon: <Users size={17} /> },
  { key: 'q8', href: '/membership', title: 'Membership', subtitle: 'Plans and prices', group: 'Your space', icon: <Users size={17} />, signedIn: true },
  { key: 'q9', href: '/notifications', title: 'Notifications', subtitle: 'Your club updates', group: 'Your space', icon: <Sparkles size={17} />, signedIn: true },
  { key: 'q10', href: '/profile', title: 'Your profile', subtitle: 'Your details', group: 'Your space', icon: <Users size={17} />, signedIn: true },
  { key: 'q11', href: '/settings', title: 'Settings', subtitle: 'Profile and preferences', group: 'Your space', icon: <Sparkles size={17} />, signedIn: true },
  { key: 'q12', href: '/my/reports', title: 'Your reports', subtitle: 'Things you have flagged', group: 'Your space', icon: <FileText size={17} />, signedIn: true },
  { key: 'q13', href: '/admin', title: 'Club admin', subtitle: 'For administrators', group: 'Admin', icon: <Sparkles size={17} />, admin: true },
]

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const auth = useContext(AuthContext)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    inputRef.current?.focus()
    const previous = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
      previous?.focus?.()
    }
  }, [])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    return QUICK_LINKS.filter((item) => {
      if (item.admin && !auth?.can('admin')) return false
      if (item.signedIn && !auth?.isAuthenticated) return false
      return `${item.title} ${item.subtitle ?? ''}`.toLowerCase().includes(term)
    })
  }, [query, auth])

  const grouped = useMemo(() => {
    const map = new Map<string, ResultItem[]>()
    results.forEach((item) => {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    })
    return Array.from(map.entries())
  }, [results])

  const go = (item: ResultItem) => {
    navigate(item.href)
    onClose()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((i) => Math.min(results.length - 1, i + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((i) => Math.max(0, i - 1))
    } else if (event.key === 'Enter' && results[activeIndex]) {
      event.preventDefault()
      go(results[activeIndex])
    } else if (event.key === 'Escape') {
      onClose()
    }
  }

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
    node?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  let runningIndex = -1

  return createPortal(
    <div
      className="palette-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Find a page">
        <div className="palette-input">
          <Search size={19} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Find a page…"
            aria-label="Find a page"
            aria-controls="palette-results"
          />
          <button type="button" className="kbd" onClick={onClose} aria-label="Close search" style={{ cursor: 'pointer' }}>
            esc
          </button>
        </div>

        <div className="palette-results" id="palette-results" role="listbox" ref={listRef}>
          {grouped.length === 0 && (
            <div className="palette-empty">
              <Search size={20} />
              <p>No pages found for “{query}”.</p>
              <span className="dim">We only search page names right now.</span>
            </div>
          )}
          <p className="dim" style={{ padding: '8px 14px' }}>Search by page name. Searching inside content is coming soon.</p>
          {grouped.map(([group, items]) => (
            <div key={group} className="palette-group">
              <div className="palette-group-label">{group}</div>
              {items.map((item) => {
                runningIndex += 1
                const index = runningIndex
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    data-index={index}
                    className={cn('palette-item', index === activeIndex && 'active')}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => go(item)}
                  >
                    <span className="palette-item-icon">{item.icon}</span>
                    <span className="palette-item-body">
                      <span className="palette-item-title">{item.title}</span>
                      {item.subtitle && <span className="palette-item-sub">{item.subtitle}</span>}
                    </span>
                    <ArrowRight size={15} className="palette-item-arrow" />
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        <div className="palette-footer">
          <span>
            <span className="kbd">↑</span> <span className="kbd">↓</span> navigate
          </span>
          <span>
            <span className="kbd">↵</span> open
          </span>
          <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={13} /> Page navigation
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
