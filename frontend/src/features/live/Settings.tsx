import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { formatHttpError, http, UNAUTHORIZED_EVENT } from '@/api/http'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

type ProfileData = { user: { first_name: string; last_name: string }; profile: { bio: string | null } | null; preferences: { email_notifications_enabled: boolean; in_app_notifications_enabled: boolean; digest_frequency: string; timezone_name: string } | null }

function SettingsForms({ data }: { data: ProfileData }) {
  const [first, setFirst] = useState(data.user.first_name)
  const [last, setLast] = useState(data.user.last_name)
  const [bio, setBio] = useState(data.profile?.bio ?? '')
  const [email, setEmail] = useState(data.preferences?.email_notifications_enabled ?? false)
  const [inApp, setInApp] = useState(data.preferences?.in_app_notifications_enabled ?? false)
  const [digest, setDigest] = useState(data.preferences?.digest_frequency ?? '')
  const [timezone, setTimezone] = useState(data.preferences?.timezone_name ?? '')
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const client = useQueryClient()
  const navigate = useNavigate()
  async function save(event: FormEvent, section: 'profile' | 'preferences' | 'password') {
    event.preventDefault(); setError(''); setMessage('')
    if (section === 'password' && password !== confirmation) { setError('Passwords do not match.'); return }
    setBusy(section)
    try {
      if (section === 'profile') await http.patch('/users/profile', { first_name: first, last_name: last, bio: bio || null })
      if (section === 'preferences') await http.patch('/users/preferences', { email_notifications_enabled: email, in_app_notifications_enabled: inApp, digest_frequency: digest, timezone_name: timezone })
      if (section === 'password') {
        await http.patch('/auth/password', { current_password: current, password, password_confirmation: confirmation })
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
        navigate('/signin', { replace: true })
        return
      }
      await client.invalidateQueries({ queryKey: ['laravel', 'profile'] })
      setMessage(section === 'profile' ? 'Profile saved.' : 'Preferences saved.')
    } catch (err) { setError(formatHttpError(err, 'Could not save your changes.')) }
    finally { setBusy('') }
  }
  return <>
    {message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}
    <form className="card card-pad-lg stack" onSubmit={event => void save(event, 'profile')}><h2 className="h3">Profile</h2>
      <Field label="First name" htmlFor="settings-first" required><Input id="settings-first" required maxLength={100} value={first} onChange={e => setFirst(e.target.value)} /></Field>
      <Field label="Last name" htmlFor="settings-last" required><Input id="settings-last" required maxLength={100} value={last} onChange={e => setLast(e.target.value)} /></Field>
      <Field label="Bio" htmlFor="settings-bio"><Textarea id="settings-bio" maxLength={1000} value={bio} onChange={e => setBio(e.target.value)} /></Field>
      <div><Button type="submit" disabled={Boolean(busy)} loading={busy === 'profile'}>Save profile</Button></div>
    </form>
    {data.preferences ? <form className="card card-pad-lg stack" onSubmit={event => void save(event, 'preferences')}><h2 className="h3">Notification preferences</h2>
      <label><input type="checkbox" checked={email} onChange={e => setEmail(e.target.checked)} /> Email notifications</label>
      <label><input type="checkbox" checked={inApp} onChange={e => setInApp(e.target.checked)} /> In-app notifications</label>
      <Field label="Digest frequency" htmlFor="settings-digest"><Select id="settings-digest" value={digest} onChange={e => setDigest(e.target.value)}><option value="immediate">Immediate</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="none">None</option></Select></Field>
      <Field label="Time zone" htmlFor="settings-timezone" hint="Use an IANA time zone, such as Africa/Nairobi."><Input id="settings-timezone" required maxLength={64} value={timezone} onChange={e => setTimezone(e.target.value)} /></Field>
      <div><Button type="submit" disabled={Boolean(busy)} loading={busy === 'preferences'}>Save preferences</Button></div>
    </form> : <p>Notification preferences are not configured for this account.</p>}
    <form className="card card-pad-lg stack" onSubmit={event => void save(event, 'password')}><h2 className="h3">Change password</h2><p className="muted">You will be signed out after changing your password.</p>
      <Field label="Current password" htmlFor="settings-current" required><Input id="settings-current" type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></Field>
      <Field label="New password" htmlFor="settings-password" required><Input id="settings-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></Field>
      <Field label="Confirm new password" htmlFor="settings-confirm" required><Input id="settings-confirm" type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></Field>
      <div><Button type="submit" disabled={Boolean(busy)} loading={busy === 'password'}>Change password</Button></div>
    </form>
  </>
}
export default function Settings() {
  const profile = useQuery({ queryKey: ['laravel', 'profile'], queryFn: () => http.get<{ data: ProfileData }>('/users/profile') })
  return <div className="container page"><PageHeader title="Settings" description="Manage your profile and account." /><div className="stack">
    {profile.isLoading && <Skeleton style={{ height: 100 }} />}
    {profile.error && <ErrorState title="Could not load settings" message={profile.error instanceof Error ? profile.error.message : undefined} onRetry={() => void profile.refetch()} />}
    {profile.data && <SettingsForms data={profile.data.data} />}
  </div></div>
}
