import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CheckCircle2, Clock, Flag, RotateCcw } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { formatDate } from '@/lib/format'

export default function MyReports() {
  const { data: reports, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => api.admin.reports(),
  })

  const mine = (reports ?? []).filter((r) => ['rp1', 'rp2', 'rp6'].includes(r.id))

  return (
    <div className="container page">
      <PageHeader
        eyebrow="Trust & safety"
        title="My reports & appeals"
        description="Track the reports you submitted and any appeals you have opened. Decisions include a reason."
        actions={
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            <ArrowLeft size={14} /> Dashboard
          </Link>
        }
      />

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton style={{ height: 300 }} />
      ) : (
        <div className="stack" style={{ gap: 10 }}>
          {mine.map((report) => (
            <div key={report.id} className="admin-card" style={{ padding: 16 }}>
              <div className="inline-flex" style={{ alignItems: 'flex-start', width: '100%', flexWrap: 'wrap', gap: 12 }}>
                <span className="notif-icon" data-type="moderation"><Flag size={15} /></span>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <strong style={{ fontSize: '0.86rem' }}>{report.title}</strong>
                  <div className="dim" style={{ fontSize: '0.84rem', marginTop: 3 }}>
                    {report.reason} · submitted {formatDate(report.createdAt)}
                  </div>
                </div>
                <Badge variant={report.status === 'open' ? 'info' : report.status === 'under_review' ? 'warning' : report.status === 'appealed' ? 'purple' : 'success'}>
                  {report.status.replace('_', ' ')}
                </Badge>
                <span className="dim" style={{ fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={11} /> {report.status === 'open' ? 'Waiting for review' : 'Updated 2 days ago'}
                </span>
              </div>
              {report.status === 'appealed' && (
                <div className="notice notice-info" style={{ marginTop: 10 }}>
                  <RotateCcw size={15} />
                  <span>Your appeal is being reviewed by a different moderator. The original decision stays on record.</span>
                </div>
              )}
              {report.status === 'upheld' && (
                <div className="notice notice-success" style={{ marginTop: 10 }}>
                  <CheckCircle2 size={15} />
                  <span>Your report was upheld and the content was actioned. Thank you for keeping the club safe.</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="grid-2" style={{ marginTop: 20 }}>
        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 8 }}>What happens next</h2>
          <div className="check-list" style={{ marginTop: 8 }}>
            {[
              'A moderator reviews the content in context.',
              'You get a notification when a decision is made.',
              'If content is removed, the owner can appeal.',
              'Serious cases may involve the club patron or university.',
            ].map((item) => (
              <div className="check-item" key={item}>
                <span className="check-icon"><CheckCircle2 size={10} /></span>
                <span style={{ fontSize: '0.78rem' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 8 }}>Report something else</h2>
          <p className="dim" style={{ fontSize: '0.8rem' }}>
            Use the Report button on any resource, project, question or comment. Choose a reason and add context.
          </p>
          <div className="row" style={{ marginTop: 12 }}>
            <Button to="/resources" variant="secondary" size="sm">Browse resources</Button>
            <Button to="/projects" variant="ghost" size="sm">Projects</Button>
            <Button to="/questions" variant="ghost" size="sm">Q&amp;A</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
