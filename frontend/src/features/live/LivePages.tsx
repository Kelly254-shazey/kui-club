import { useQuery } from '@tanstack/react-query'
import { http } from '@/api/http'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

type Value = string | number | boolean | null
interface Profile { user: { display_name: string | null; first_name: string; last_name: string; email: string; registration_no: string | null; account_status: string }; department: { department_name: string } | null; profile: { bio: string | null } | null }
interface Plan { membership_plan_id: number; plan_name: string; description: string | null; price_amount: string | number; currency: string; duration_days: number }
function ErrorMessage({ error, retry }: { error: unknown; retry: () => void }) { return <ErrorState title="We could not load this" message={error instanceof Error ? error.message : undefined} onRetry={retry} /> }

export function Profile() {
  const q = useQuery({ queryKey: ['laravel', 'profile'], queryFn: () => http.get<{ data: Profile }>('/users/profile') })
  const p = q.data?.data
  return <div className="container page"><PageHeader title="Your profile" description="The details the club has for you." />{q.isLoading && <Skeleton style={{height: 100}} />}{q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}{p && <div className="card card-pad-lg stack"><h2 className="h3">{p.user.display_name || `${p.user.first_name} ${p.user.last_name}`}</h2><p>{p.user.email}</p>{p.user.registration_no && <p>Registration: {p.user.registration_no}</p>}{p.department && <p>Department: {p.department.department_name}</p>}<p>Account: {p.user.account_status === 'active' ? 'Active' : p.user.account_status}</p>{p.profile?.bio && <p>{p.profile.bio}</p>}<Button to="/settings" variant="secondary" size="sm">Edit your details</Button></div>}</div>
}

export function Membership() {
  const q = useQuery({ queryKey: ['laravel', 'membership-plans'], queryFn: () => http.get<{ data: Plan[] }>('/membership/plans') })
  return <div className="container page"><PageHeader title="Membership" description="What it costs to join the club." />{q.isLoading && <Skeleton style={{height: 100}} />}{q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}{q.data?.data.length === 0 && <p>There are no plans to show right now.</p>}<div className="stack">{q.data?.data.map(p => <div className="card card-pad-lg" key={p.membership_plan_id}><h2 className="h3">{p.plan_name}</h2><p>{p.description}</p><p>{p.currency} {p.price_amount} · {p.duration_days} days</p></div>)}</div><p className="hint" style={{marginTop: 16}}>Paying online is not open yet. If you would like to join, please talk to the club and we will sort it out.</p></div>
}

const kpiLabels: Record<string, string> = { active_users: 'Active members', active_memberships: 'Current memberships', content_pending_review: 'Waiting for review', open_reports: 'Open reports', open_appeals: 'Open appeals', upcoming_events: 'Upcoming events', pending_payments: 'Payments in progress', failed_notification_deliveries: 'Messages not delivered' }
const adminShortcuts: [string, string][] = [
  ['People and roles', '/admin/users'],
  ['Events', '/admin/events'],
  ['Reports and appeals', '/admin/reports'],
  ['Moderation queue', '/moderation'],
  ['Club settings', '/admin/settings'],
]

export function AdminDashboard() {
  const q = useQuery({ queryKey: ['laravel', 'admin-dashboard'], queryFn: () => http.get<{data: Record<string, Value>}>('/admin/dashboard') })
  const entries = q.data ? Object.entries(q.data.data).filter(([key]) => key in kpiLabels) : []
  return <div className="container page">
    <PageHeader title="Club overview" description="A quick look at how things are going." />
    {q.isLoading && <Skeleton style={{height: 100}} />}
    {q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}
    {q.data && entries.length === 0 && <p className="muted">There is nothing to report yet.</p>}
    {entries.length > 0 && <div className="feature-grid">{entries.map(([key,value]) => <div className="card card-pad-lg" key={key}><p className="muted">{kpiLabels[key]}</p><strong className="h2">{String(value ?? '—')}</strong></div>)}</div>}
    <section className="stack" style={{ marginTop: 28 }}>
      <h2 className="h2">Where would you like to go?</h2>
      <div className="feature-grid">{adminShortcuts.map(([label, to]) => <div className="card card-pad-lg" key={to}><h3 className="h3">{label}</h3><Button to={to} variant="ghost" size="sm">Open</Button></div>)}</div>
    </section>
  </div>
}

const studentShortcuts: [string, string][] = [
  ['Study resources', '/resources'],
  ['Student projects', '/projects'],
  ['Project ideas', '/ideas'],
  ['Coding groups', '/groups'],
  ['Events', '/events'],
  ['Forums', '/forums'],
  ['Notifications', '/notifications'],
  ['Your profile', '/profile'],
  ['Membership', '/membership'],
  ['Settings', '/settings'],
  ['Your reports', '/my/reports'],
]

export function Dashboard() {
  const { user } = useAuth()
  return <div className="container page">
    <PageHeader title={`Good to see you${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`} description="Pick up where you left off, or try something new." />
    <div className="feature-grid">{studentShortcuts.map(([label, to]) => <div className="card card-pad-lg" key={to}><h2 className="h3">{label}</h2><Button to={to} variant="ghost" size="sm">Open</Button></div>)}</div>
  </div>
}
