import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle, Send, X, ArrowRight } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { answer, greeting, type Reply } from './guide'
import { cn } from '@/lib/cn'

type Message = {
  id: number
  from: 'guide' | 'you'
  text: string
  actions?: Reply['actions']
}

let nextId = 1

export function Assistant() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [unread, setUnread] = useState(0)

  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const logRef = useRef<HTMLDivElement>(null)

  const identity = {
    name: user?.name ?? null,
    signedIn: isAuthenticated,
    isAdmin: user?.roles.some((r) => r === 'admin' || r === 'super_admin') ?? false,
  }

  const say = (reply: Reply) => {
    setMessages((m) => [...m, { id: nextId++, from: 'guide', text: reply.text, actions: reply.actions }])
    setSuggestions(reply.suggestions ?? [])
  }

  const ask = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return
    setMessages((m) => [...m, { id: nextId++, from: 'you', text: trimmed }])
    setSuggestions([])
    setDraft('')
    say(answer(trimmed, identity))
  }

  const openPanel = () => {
    setOpen(true)
    setUnread(0)
    if (messages.length === 0) say(greeting(identity))
    // Focus lands on the input once the panel is in the DOM.
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  const closePanel = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  // Escape closes; focus is trapped inside the dialog while it is open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closePanel()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusables.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Keep the newest message in view.
  useEffect(() => {
    if (!open) return
    const node = logRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [messages, open, suggestions])

  const go = (to: string) => {
    navigate(to)
    closePanel()
  }

  return (
    <div className="assistant">
      {open && (
        <div
          className="assistant-panel"
          role="dialog"
          aria-modal="true"
          aria-label="KUI guide"
          ref={panelRef}
        >
          <div className="assistant-head">
            <span className="assistant-mark" aria-hidden="true">
              <MessageCircle size={17} />
            </span>
            <div className="assistant-headtext">
              <h2>KUI guide</h2>
              <p>I point you to the right page</p>
            </div>
            <button type="button" className="assistant-close" onClick={closePanel} aria-label="Close the guide">
              <X size={17} />
            </button>
          </div>

          <div className="assistant-log" ref={logRef}>
            {messages.map((m) =>
              m.from === 'guide' ? (
                <div className="assistant-row" key={m.id}>
                  <div className="assistant-bubble assistant-bubble-guide">
                    <p>{m.text}</p>
                    {m.actions && m.actions.length > 0 && (
                      <div className="assistant-actions">
                        {m.actions.map((a) => (
                          <button key={a.to} type="button" className="assistant-go" onClick={() => go(a.to)}>
                            {a.label}
                            <ArrowRight size={13} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="assistant-row assistant-row-you" key={m.id}>
                  <div className="assistant-bubble assistant-bubble-you">
                    <p>{m.text}</p>
                  </div>
                </div>
              ),
            )}
          </div>

          {suggestions.length > 0 && (
            <div className="assistant-chips" aria-label="Suggested questions">
              {suggestions.map((s) => (
                <button key={s} type="button" className="assistant-chip" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="assistant-form"
            onSubmit={(e) => {
              e.preventDefault()
              ask(draft)
            }}
          >
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask where something is…"
              aria-label="Ask the guide"
              autoComplete="off"
            />
            <button type="submit" aria-label="Send" disabled={!draft.trim()}>
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        className={cn('assistant-fab', open && 'assistant-fab-open')}
        onClick={open ? closePanel : openPanel}
        aria-label={open ? 'Close the guide' : 'Open the KUI guide'}
        aria-expanded={open}
      >
        <MessageCircle size={21} />
        {/* A bare icon in the corner is easy to miss. On desktop, say what it is. */}
        {!open && <span className="assistant-fab-label">Guide</span>}
        {!open && unread > 0 && <span className="assistant-unread">{unread}</span>}
      </button>
    </div>
  )
}
