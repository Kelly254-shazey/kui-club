import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Calendar,
  FileText,
  FolderKanban,
  MessageCircleQuestion,
  Search,
  Sparkles,
  Users,
  Video,
} from 'lucide-react'
import { api } from '@/api'
import { cn } from '@/lib/cn'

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
}

const QUICK_LINKS: ResultItem[] = [
  { key: 'q1', href: '/dashboard', title: 'Dashboard', subtitle: 'Your activity and shortcuts', group: 'Quick links', icon: <Sparkles size={17} /> },
  { key: 'q2', href: '/resources', title: 'Academic resources', subtitle: 'Notes, past papers and tutorials', group: 'Quick links', icon: <FileText size={17} /> },
  { key: 'q3', href: '/projects', title: 'Project showcase', subtitle: 'Student builds and demos', group: 'Quick links', icon: <FolderKanban size={17} /> },
  { key: 'q4', href: '/questions', title: 'Questions & answers', subtitle: 'Ask and learn together', group: 'Quick links', icon: <MessageCircleQuestion size={17} /> },
  { key: 'q5', href: '/discord', title: 'Discord coding nights', subtitle: 'Upcoming sessions and recordings', group: 'Quick links', icon: <Video size={17} /> },
  { key: 'q6', href: '/membership', title: 'Membership', subtitle: 'Plans, status and history', group: 'Quick links', icon: <Users size={17} /> },
]

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query), 220)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setActiveIndex(0)
  }, [debounced])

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

  const { data } = useQuery({
    queryKey: ['global-search', debounced],
    queryFn: () => api.search(debounced),
    enabled: debounced.trim().length > 1,
    staleTime: 60_000,
  })

  const results = useMemo<ResultItem[]>(() => {
    if (debounced.trim().length < 2) return QUICK_LINKS
    const out: ResultItem[] = []
    data?.resources.forEach((r) =>
      out.push({
        key: `r-${r.id}`,
        href: `/resources/${r.id}`,
        title: r.title,
        subtitle: `${r.courseCode} · ${r.type}`,
        group: 'Resources',
        icon: <FileText size={17} />,
      }),
    )
    data?.projects.forEach((p) =>
      out.push({
        key: `p-${p.id}`,
        href: `/projects/${p.id}`,
        title: p.title,
        subtitle: p.tagline,
        group: 'Projects',
        icon: <FolderKanban size={17} />,
      }),
    )
    data?.questions.forEach((q) =>
      out.push({
        key: `q-${q.id}`,
        href: `/questions/${q.id}`,
        title: q.title,
        subtitle: `${q.answers.length} answer${q.answers.length === 1 ? '' : 's'} · ${q.course}`,
        group: 'Questions',
        icon: <MessageCircleQuestion size={17} />,
      }),
    )
    data?.groups.forEach((g) =>
      out.push({
        key: `g-${g.id}`,
        href: `/groups/${g.id}`,
        title: g.name,
        subtitle: g.description,
        group: 'Groups',
        icon: <Users size={17} />,
      }),
    )
    data?.events.forEach((e) =>
      out.push({
        key: `e-${e.id}`,
        href: `/events/${e.id}`,
        title: e.title,
        subtitle: e.venue,
        group: 'Events',
        icon: <Calendar size={17} />,
      }),
    )
    data?.recordings.forEach((r) =>
      out.push({
        key: `v-${r.id}`,
        href: '/discord/recordings',
        title: r.title,
        subtitle: `${r.topic} · ${r.duration}`,
        group: 'Recordings',
        icon: <Video size={17} />,
      }),
    )
    return out
  }, [data, debounced])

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
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search KUI">
        <div className="palette-input">
          <Search size={19} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search resources, projects, questions, groups…"
            aria-label="Search KUI"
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
              <p>No results for “{debounced}”.</p>
              <span className="dim">Try a course code, a technology or a topic.</span>
            </div>
          )}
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
            <Sparkles size={13} /> KUI search
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
