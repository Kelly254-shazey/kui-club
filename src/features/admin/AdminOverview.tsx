import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  CreditCard,
  FileCheck2,
  Flag,
  ScrollText,
  ShieldCheck,
  Users,
  UserCheck,
} from 'lucide-react'
import { api } from '@/api'
import { StatTile } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { formatCurrency } from '@/lib/format'

const WEEKS = [12, 18, 9, 24, 31, 22, 28, 35, 19, 42, 27, 23]

export default function AdminOverview() {
  const { data: stats, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.admin.stats(),
  })
  const { data: audit } = useQuery({ queryKey: ['admin-audit'], queryFn: () => api.admin.audit() })
  const { data: reports } = useQuery({ queryKey: ['admin-reports'], queryFn: () => api.admin.reports() })

  const max = Math.max(...WEEKS)
  const pendingReports = reports?.filter((r) => r.status === 'open' || r.status === 'under_review') ?? []

  // An admin console that renders zeros because the request failed is worse
  // than one that says it failed — so say it.
  if (isError) {
    return (
      <div className="container page">
        <ErrorState onRetry={() => refetch()} />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div>
        <Skeleton style={{ height: 40, marginBottom: 20 }} />
        <div className="admin-stats">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 100 }} />
          ))}
        </div>
        <Skeleton style={{ height: 300 }} />
      </div>
    )
  }

  return (
    <div>
      <div className="page-head" style={{ marginBottom: 22 }}>
        <div className="page-head-main">
          <span className="eyebrow">Admin console</span>
          <h1 className="admin-title">Operations overview</h1>
          <p className="admin-sub">A calm view of the club: members, content, payments and moderation.</p>
        </div>
        <div className="page-head-actions">
          <Badge variant="gold" dot>
            <ShieldCheck size={11} /> Admin access
          </Badge>
        </div>
      </div>

      <div className="admin-stats">
        <StatTile label="Total users" value={String(stats?.users)} delta={`+${stats?.weeklySignups} this week`} icon={<Users size={16} />} />
        <StatTile label="Active members" value={String(stats?.activeMembers)} delta="53% of users" icon={<UserCheck size={16} />} />
        <StatTile label="Pending reviews" value={String(stats?.pendingReviews)} delta={`${stats?.openReports} open reports`} icon={<FileCheck2 size={16} />} />
        <StatTile label="Revenue (KES)" value={formatCurrency(stats?.revenue ?? 0)} delta="this semester" icon={<CreditCard size={16} />} />
      </div>

      <div className="dash-columns" style={{ marginTop: 4 }}>
        <div className="dash-stack">
          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Weekly sign-ups</h2>
              <span className="dim" style={{ fontSize: '0.84rem' }}>Last 12 weeks</span>
            </div>
            <div className="admin-chart" style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 180, paddingTop: 10 }}>
              {WEEKS.map((value, index) => (
                <div key={index} className="admin-bar" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, height: '100%', justifyContent: 'flex-end' }}>
                  <span className="dim admin-bar-value" style={{ fontSize: '0.78rem' }}>{value}</span>
                  <div
                    style={{
                      width: '100%',
                      height: `${(value / max) * 100}%`,
                      minHeight: 8,
                      borderRadius: '6px 6px 2px 2px',
                      background: index === WEEKS.length - 2
                        ? 'linear-gradient(180deg, var(--accent-300), var(--accent-500))'
                        : 'linear-gradient(180deg, color-mix(in srgb, var(--accent-500) 55%, transparent), color-mix(in srgb, var(--accent-500) 18%, transparent))',
                    }}
                  />
                  <span className="dim admin-bar-label" style={{ fontSize: '0.78rem' }}>W{index + 1}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Needs attention</h2>
              <Link to="/admin/reports" className="inline-flex" style={{ fontSize: '0.84rem', color: 'var(--accent-300)' }}>
                Open queue <ArrowRight size={12} />
              </Link>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {pendingReports.slice(0, 3).map((report) => (
                <div key={report.id} className="inline-flex" style={{ padding: '10px 12px', border: '1px solid var(--line)', borderRadius: 10, background: 'var(--panel)', alignItems: 'flex-start' }}>
                  <span className="notif-icon" data-type="moderation" style={{ width: 30, height: 30 }}>
                    <Flag size={14} />
                  </span>
                  <div style={{ marginLeft: 10, minWidth: 0, flex: 1 }}>
                    <strong style={{ fontSize: '0.8rem' }}>{report.title}</strong>
                    <div className="dim" style={{ fontSize: '0.8rem' }}>{report.reason} · {report.reporter}</div>
                  </div>
                  <Badge variant={report.severity === 'high' ? 'danger' : report.severity === 'medium' ? 'warning' : 'info'}>
                    {report.severity}
                  </Badge>
                </div>
              ))}
              {pendingReports.length === 0 && (
                <p className="dim" style={{ fontSize: '0.8rem' }}>No open reports. The queue is clear.</p>
              )}
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <Link to="/admin/reports" className="btn btn-secondary btn-sm">Review reports</Link>
              <Link to="/admin/users" className="btn btn-ghost btn-sm">Manage users</Link>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Quick links</h2>
            </div>
            <div className="grid-2">
              {[
                { to: '/admin/users', label: 'Users & roles', icon: Users, desc: 'Accounts, departments and grants' },
                { to: '/admin/payments', label: 'Payment reconciliation', icon: CreditCard, desc: 'Match provider records' },
                { to: '/admin/reports', label: 'Reports & appeals', icon: Flag, desc: 'Moderation decisions' },
                { to: '/admin/audit', label: 'Audit log', icon: ScrollText, desc: 'Read-only sensitive actions' },
              ].map((link) => {
                const Icon = link.icon
                return (
                  <Link key={link.to} to={link.to} className="card card-hover" style={{ padding: 16 }}>
                    <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 6 }}>
                      <Icon size={16} />
                      <strong style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{link.label}</strong>
                    </div>
                    <p className="dim" style={{ fontSize: '0.84rem' }}>{link.desc}</p>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>

        <aside className="dash-stack">
          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Recent audit entries</h2>
              <Link to="/admin/audit" className="inline-flex" style={{ fontSize: '0.84rem', color: 'var(--accent-300)' }}>
                All <ArrowRight size={12} />
              </Link>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {audit?.slice(0, 5).map((entry) => (
                <div key={entry.id} className="inline-flex" style={{ alignItems: 'flex-start' }}>
                  <span className="activity-dot" style={{ marginTop: 5 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.88rem' }}>
                      <strong>{entry.actor}</strong> <span className="dim">{entry.action}</span>
                    </div>
                    <div className="dim" style={{ fontSize: '0.78rem' }}>{entry.target}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-head">
              <h2>System status</h2>
            </div>
            <div className="stack" style={{ gap: 9 }}>
              {[
                ['API', 'Operational'],
                ['Object storage', 'Operational'],
                ['Payment webhooks', 'Operational'],
                ['Discord invite', 'Not configured'],
                ['Email delivery', 'Operational'],
              ].map(([service, status]) => (
                <div key={service} className="settings-row" style={{ padding: '7px 0' }}>
                  <span style={{ fontSize: '0.88rem' }}>{service}</span>
                  <Badge variant={status === 'Operational' ? 'success' : 'warning'} dot>
                    {status}
                  </Badge>
                </div>
              ))}
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              Status reflects mock data. Real health checks should come from the backend.
            </p>
          </div>

          <div className="admin-card">
            <div className="admin-card-head">
              <h2>This week</h2>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <div className="settings-row" style={{ padding: '6px 0' }}>
                <span className="dim" style={{ fontSize: '0.88rem' }}>New sign-ups</span>
                <strong style={{ fontSize: '0.82rem' }}>+{stats?.weeklySignups}</strong>
              </div>
              <div className="settings-row" style={{ padding: '6px 0' }}>
                <span className="dim" style={{ fontSize: '0.88rem' }}>Resources published</span>
                <strong style={{ fontSize: '0.82rem' }}>14</strong>
              </div>
              <div className="settings-row" style={{ padding: '6px 0' }}>
                <span className="dim" style={{ fontSize: '0.88rem' }}>Open reports</span>
                <strong style={{ fontSize: '0.82rem' }}>{stats?.openReports}</strong>
              </div>
              <div className="settings-row" style={{ padding: '6px 0' }}>
                <span className="dim" style={{ fontSize: '0.88rem' }}>Payments pending</span>
                <strong style={{ fontSize: '0.82rem' }}>1</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
