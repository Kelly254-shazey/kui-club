import { cn } from '@/lib/cn'

export function CapacityBar({
  current,
  capacity,
  label,
  compact,
}: {
  current: number
  capacity: number
  label?: string
  compact?: boolean
}) {
  const pct = Math.min(100, Math.round((current / capacity) * 100))
  const remaining = Math.max(0, capacity - current)
  return (
    <div className={cn('capacity', compact && 'capacity-compact')}>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <span className="capacity-label">
        {label ?? (
          <>
            {current} / {capacity}
            {remaining > 0 ? ` · ${remaining} open` : ' · full'}
          </>
        )}
      </span>
    </div>
  )
}
