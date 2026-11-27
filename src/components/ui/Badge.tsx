import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant =
  | 'default'
  | 'neutral'
  | 'mint'
  | 'gold'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'purple'
  | 'outline'

interface BadgeProps {
  variant?: Variant
  dot?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}

export function Badge({ variant = 'default', dot, className, style, children }: BadgeProps) {
  return (
    <span className={cn('badge', `badge-${variant}`, dot && 'badge-dot', className)} style={style}>
      {children}
    </span>
  )
}

export function Chip({
  active,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button type="button" className={cn('chip', className)} data-active={active ? 'true' : 'false'} {...rest}>
      {children}
    </button>
  )
}
