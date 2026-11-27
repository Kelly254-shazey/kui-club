import { Badge } from '@/components/ui/Badge'
import type { MembershipState, RequestStatus, ResourceStatus } from '@/data/types'

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: 'mint' | 'gold' | 'success' | 'danger' | 'warning' | 'info' | 'purple' | 'default' }> = {
    published: { label: 'Published', variant: 'success' },
    in_review: { label: 'In review', variant: 'warning' },
    rejected: { label: 'Rejected', variant: 'danger' },
    draft: { label: 'Draft', variant: 'default' },
    restricted: { label: 'Restricted', variant: 'warning' },
    removed: { label: 'Removed', variant: 'danger' },
    pending: { label: 'Pending', variant: 'warning' },
    accepted: { label: 'Accepted', variant: 'success' },
    declined: { label: 'Declined', variant: 'danger' },
    active: { label: 'Active', variant: 'success' },
    expiring: { label: 'Expiring soon', variant: 'warning' },
    expired: { label: 'Expired', variant: 'danger' },
    payment_pending: { label: 'Payment pending', variant: 'info' },
    scheduled: { label: 'Scheduled', variant: 'info' },
    updated: { label: 'Updated', variant: 'warning' },
    cancelled: { label: 'Cancelled', variant: 'danger' },
    open: { label: 'Open', variant: 'info' },
    under_review: { label: 'Under review', variant: 'warning' },
    upheld: { label: 'Upheld', variant: 'success' },
    restored: { label: 'Restored', variant: 'mint' },
    appealed: { label: 'Appealed', variant: 'purple' },
    completed: { label: 'Completed', variant: 'success' },
    failed: { label: 'Failed', variant: 'danger' },
    refunded: { label: 'Refunded', variant: 'default' },
  }
  const item = map[status] ?? { label: status, variant: 'default' as const }
  return <Badge variant={item.variant}>{item.label}</Badge>
}

export function ResourceStatusBadge({ status }: { status: ResourceStatus }) {
  return <StatusBadge status={status} />
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <StatusBadge status={status} />
}

export function MembershipBadge({ state }: { state: MembershipState }) {
  return (
    <Badge variant={state === 'active' ? 'mint' : state === 'expiring' ? 'warning' : state === 'payment_pending' ? 'info' : 'default'}>
      {state.replace('_', ' ')}
    </Badge>
  )
}
