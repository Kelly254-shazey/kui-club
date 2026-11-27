import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Lock, ScrollText, Search } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'

const ACTION_LABELS: Record<string, string> = {
  'role.grant': 'Role granted',
  'role.revoke': 'Role revoked',
  'resource.approve': 'Resource approved',
  'resource.reject': 'Resource rejected',
  'group.request.accept': 'Join request accepted',
  'group.request.decline': 'Join request declined',
  'report.resolve': 'Report resolved',
  'payment.reconcile': 'Payment reconciled',
  'event.update': 'Event updated',
  'user.suspend': 'User suspended',
  'recording.publish': 'Recording published',
}

export default function AdminAudit() {
  const toast = useToast()
  const { data: audit, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => api.admin.audit(),
  })
  const [search, setSearch] = useState('')
  const [actor, setActor] = useState('All')

  const filtered = useMemo(
    () =>
      (audit ?? []).filter((entry) => {
        const matchesSearch =
          !search ||
          entry.action.toLowerCase().includes(search.toLowerCase()) ||
          entry.target.toLowerCase().includes(search.toLowerCase()) ||
          entry.detail.toLowerCase().includes(search.toLowerCase())
        const matchesActor = actor === 'All' || entry.actor === actor
        return matchesSearch && matchesActor
      }),
    [audit, search, actor],
  )

  const actors = useMemo(() => Array.from(new Set((audit ?? []).map((a) => a.actor))), [audit])

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Accountability"
        title="Audit log"
        description="An append-only record of sensitive actions. Read-only here — the backend writes every entry."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={15} />}
            onClick={() => toast('success', 'Export prepared', 'The audit export will be emailed to admins.')}
          >
            Export log
          </Button>
        }
      />

      <div className="admin-card" style={{ marginBottom: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <div className="input-group">
            <Search size={16} className="input-group-icon" />
            <input
              className="input"
              placeholder="Search action, target or detail…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search audit log"
            />
          </div>
          <div style={{ minWidth: 190 }}>
            <Select value={actor} onChange={(e) => setActor(e.target.value)} aria-label="Filter by actor">
              <option value="All">All actors</option>
              {actors.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </div>
          <span className="browse-count">{filtered.length} entries</span>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton style={{ height: 420 }} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Detail</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ fontSize: '0.84rem', color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                    {new Date(entry.createdAt).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td style={{ fontWeight: 500 }}>{entry.actor}</td>
                  <td>
                    <Badge variant={entry.action.includes('suspend') || entry.action.includes('reject') ? 'danger' : 'outline'}>
                      {ACTION_LABELS[entry.action] ?? entry.action}
                    </Badge>
                  </td>
                  <td>{entry.target}</td>
                  <td className="dim" style={{ fontSize: '0.88rem' }}>{entry.detail}</td>
                  <td className="mono" style={{ fontSize: '0.8rem' }}>{entry.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid-2" style={{ marginTop: 18 }}>
        <div className="admin-card">
          <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
            <Lock size={16} />
            <h2 className="h3">Append-only by design</h2>
          </div>
          <p className="dim" style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
            Admins can read this log but cannot edit it from the interface. The backend rejects mutations to audit
            records and keeps the original entry even when a decision is later reversed on appeal.
          </p>
        </div>
        <div className="admin-card">
          <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
            <ScrollText size={16} />
            <h2 className="h3">What is logged</h2>
          </div>
          <p className="dim" style={{ fontSize: '0.8rem', lineHeight: 1.6 }}>
            Role grants, suspensions, resource decisions, moderation outcomes, payment reconciliation and recording
            publication. Routine reads and ordinary student actions are not logged.
          </p>
        </div>
      </div>
    </div>
  )
}
