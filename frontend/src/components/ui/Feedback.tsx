import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'
import { AlertTriangle, Compass, Lock, RefreshCw, WifiOff } from 'lucide-react'

export function Skeleton({
  className,
  circle,
  style,
}: {
  className?: string
  circle?: boolean
  style?: CSSProperties
}) {
  return <div className={cn('skeleton', circle && 'skeleton-circle', className)} style={style} aria-hidden="true" />
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className="skeleton skeleton-text"
          style={{ width: `${100 - (index % 3) * 14}%` }}
        />
      ))}
    </div>
  )
}

export function Spinner({ size = 'md', label }: { size?: 'sm' | 'md' | 'lg'; label?: string }) {
  return (
    <span role="status" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <span className={cn('spinner', size === 'lg' && 'lg')} />
      {label && <span className="dim" style={{ fontSize: '0.85rem' }}>{label}</span>}
      <span className="sr-only">Loading</span>
    </span>
  )
}

export function LoadingBlock({ height = 220 }: { height?: number }) {
  return <Skeleton style={{ height }} />
}

export function EmptyState({
  icon,
  title = 'Nothing here yet',
  message,
  action,
}: {
  icon?: ReactNode
  title?: string
  message?: string
  action?: ReactNode
}) {
  return (
    <div className="state">
      <div className="state-icon">{icon ?? <Compass size={24} />}</div>
      <div className="state-title">{title}</div>
      {message && <p className="state-msg">{message}</p>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'Please try again in a moment.',
  onRetry,
}: {
  title?: string
  message?: string
  onRetry?: () => void
}) {
  return (
    <div className="state">
      <div className="state-icon" style={{ color: 'var(--danger)' }}>
        <AlertTriangle size={24} />
      </div>
      <div className="state-title">{title}</div>
      <p className="state-msg">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} icon={<RefreshCw size={14} />}>
          Try again
        </Button>
      )}
    </div>
  )
}

export function OfflineState() {
  return (
    <div className="state">
      <div className="state-icon">
        <WifiOff size={24} />
      </div>
      <div className="state-title">You are offline</div>
      <p className="state-msg">Some pages may be available from cache. Reconnect to load the latest content.</p>
    </div>
  )
}

export function ForbiddenState({
  title = 'You do not have access to this',
  message = 'This area needs a role or active membership you do not currently have. If you think this is a mistake, contact the club admins.',
}: {
  title?: string
  message?: string
}) {
  return (
    <div className="state">
      <div className="state-icon" style={{ color: 'var(--warning)' }}>
        <Lock size={24} />
      </div>
      <div className="state-title">{title}</div>
      <p className="state-msg">{message}</p>
    </div>
  )
}
