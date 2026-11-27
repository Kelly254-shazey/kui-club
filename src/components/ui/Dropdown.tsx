import { useEffect, useRef, useState, type ReactNode } from 'react'

export function Dropdown({
  trigger,
  children,
  align = 'right',
  ariaLabel,
}: {
  trigger: ReactNode
  children: ReactNode
  align?: 'left' | 'right'
  ariaLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="dropdown" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={ariaLabel}
        style={{ all: 'unset', cursor: 'pointer', display: 'inline-flex' }}
      >
        {trigger}
      </button>
      {open && (
        <div
          className="dropdown-menu"
          role="menu"
          style={align === 'left' ? { left: 0, right: 'auto' } : undefined}
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  )
}
