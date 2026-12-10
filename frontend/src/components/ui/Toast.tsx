import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { subscribeToast } from './toastBus'
import { createPortal } from 'react-dom'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'

type ToastKind = 'success' | 'error' | 'info'
interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  message?: string
}

interface ToastContextValue {
  toast: (kind: ToastKind, title: string, message?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)
let toastId = 0

const ICONS: Record<ToastKind, ReactNode> = {
  success: <CheckCircle2 size={19} />,
  error: <XCircle size={19} />,
  info: <Info size={19} />,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const toast = useCallback((kind: ToastKind, title: string, message?: string) => {
    const id = ++toastId
    setItems((prev) => [...prev.slice(-3), { id, kind, title, message }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 4500)
  }, [])

  // Let code outside the tree (the query cache) publish through us.
  useEffect(() => subscribeToast(toast), [toast])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="toast-region" role="status" aria-live="polite">
          {items.map((item) => (
            <div key={item.id} className={`toast toast-${item.kind}`}>
              <span className="toast-icon">{ICONS[item.kind]}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="toast-title">{item.title}</div>
                {item.message && <div className="toast-msg">{item.message}</div>}
              </div>
              <button
                type="button"
                className="btn-ghost"
                style={{ padding: 4, borderRadius: 6, color: 'var(--text-3)' }}
                onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx.toast
}
