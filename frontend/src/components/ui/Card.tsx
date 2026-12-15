import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean
  solid?: boolean
  glow?: boolean
  padding?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

export function Card({ hover, solid, glow, padding = 'md', className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'card',
        hover && 'card-hover',
        solid && 'card-solid',
        glow && 'card-glow',
        padding === 'sm' && 'card-pad-sm',
        padding === 'lg' && 'card-pad-lg',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export function StatTile({
  label,
  value,
  delta,
  icon,
}: {
  label: string
  value: string
  delta?: string
  icon?: ReactNode
}) {
  return (
    <div className="stat-tile">
      <div className="stat-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{label}</span>
        {icon && <span style={{ color: 'var(--accent-400)' }}>{icon}</span>}
      </div>
      <div className="stat-value">{value}</div>
      {delta && <span className="stat-delta">{delta}</span>}
    </div>
  )
}
