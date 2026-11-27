import { useQuery } from '@tanstack/react-query'
import { http } from '@/api/http'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

type Value = string | number | boolean | null
interface Profile { user: { display_name: string | null; first_name: string; last_name: string; email: string; registration_no: string | null; account_status: string }; department: { department_name: string } | null; profile: { bio: string | null } | null }
interface Plan { membership_plan_id: number; plan_name: string; description: string | null; price_amount: string | number; currency: string; duration_days: number }
function ErrorMessage({ error, retry }: { error: unknown; retry: () => void }) { return <ErrorState title="Could not load this information" message={error instanceof Error ? error.message : undefined} onRetry={retry} /> }
export function Profile() {
  const q = useQuery({ queryKey: ['laravel', 'profile'], queryFn: () => http.get<{ data: Profile }>('/users/profile') })
  const p = q.data?.data
  return <div className="container page"><PageHeader title="Profile" description="Your account information from the platform." />{q.isLoading && <Skeleton style={{height: 100}} />}{q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}{p && <div className="card card-pad-lg stack"><h2 className="h3">{p.user.display_name || `${p.user.first_name} ${p.user.last_name}`}</h2><p>{p.user.email}</p>{p.user.registration_no && <p>Registration: {p.user.registration_no}</p>}{p.department && <p>Department: {p.department.department_name}</p>}<p>Account: {p.user.account_status}</p>{p.profile?.bio && <p>{p.profile.bio}</p>}</div>}</div>
}
export function Membership() {
  const q = useQuery({ queryKey: ['laravel', 'membership-plans'], queryFn: () => http.get<{ data: Plan[] }>('/membership/plans') })
  return <div className="container page"><PageHeader title="Membership plans" description="Available plans supplied by the platform." />{q.isLoading && <Skeleton style={{height: 100}} />}{q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}{q.data?.data.length === 0 && <p>No plans are currently available.</p>}<div className="stack">{q.data?.data.map(p => <div className="card card-pad-lg" key={p.membership_plan_id}><h2 className="h3">{p.plan_name}</h2><p>{p.description}</p><p>{p.currency} {p.price_amount} · {p.duration_days} days</p></div>)}</div><p className="hint" style={{marginTop: 16}}>Online checkout and membership status are not connected yet.</p></div>
}
const kpiLabels: Record<string, string> = { active_users: 'Active users', active_memberships: 'Active memberships', content_pending_review: 'Content pending review', open_reports: 'Open reports', open_appeals: 'Open appeals', upcoming_events: 'Upcoming events', pending_payments: 'Pending payments', failed_notification_deliveries: 'Failed notification deliveries' }
export function AdminDashboard() {
  const q = useQuery({ queryKey: ['laravel', 'admin-dashboard'], queryFn: () => http.get<{data: Record<string, Value>}>('/admin/dashboard') })
  return <div className="container page"><PageHeader title="Admin overview" description="Current platform statistics from Laravel." />{q.isLoading && <Skeleton style={{height: 100}} />}{q.error && <ErrorMessage error={q.error} retry={() => void q.refetch()} />}{q.data && <div className="feature-grid">{Object.entries(q.data.data).filter(([key]) => key in kpiLabels).map(([key,value]) => <div className="card card-pad-lg" key={key}><p className="muted">{kpiLabels[key]}</p><strong className="h2">{String(value ?? '—')}</strong></div>)}</div>}</div>
}

export function Dashboard() {
  const { user } = useAuth()
  return <div className="container page"><PageHeader title={`Hello, ${user?.name || 'there'}`} description="Choose where to go next." /><div className="feature-grid">{[['Resources', '/resources'], ['Projects', '/projects'], ['Coding groups', '/groups'], ['Events', '/events'], ['Your profile', '/profile'], ['Membership plans', '/membership']].map(([label, to]) => <div className="card card-pad-lg" key={to}><h2 className="h3">{label}</h2><Button to={to} variant="ghost">Open</Button></div>)}</div><p className="hint" style={{marginTop: 20}}>Activity and personal statistics are not connected yet.</p></div>
}
