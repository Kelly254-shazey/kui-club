import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Laptop, Lock, ShieldCheck, Smartphone, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Field, Input } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'
import { useTheme } from '@/auth/AuthContext'

export default function SettingsPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()
  const [sessions, setSessions] = useState([
    { id: 's1', device: 'Chrome on Windows', place: 'Nairobi, KE', current: true, when: 'Active now' },
    { id: 's2', device: 'Safari on iPhone', place: 'Nairobi, KE', current: false, when: '3 days ago' },
    { id: 's3', device: 'Firefox on Linux', place: 'Eldoret, KE', current: false, when: '2 weeks ago' },
  ])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')

  useEffect(() => {
    document.title = 'Settings · KUI'
  }, [])

  if (!user) return null

  const revoke = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id))
    toast('success', 'Session revoked', 'That device was signed out.')
  }

  const onToggleTheme = () => {
    toggleTheme()
    toast('success', 'Theme updated', theme === 'dark' ? 'Light theme on.' : 'Dark theme on.')
  }

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1 className="page-head-title">Settings</h1>
          <p className="page-head-sub">Account, privacy, appearance and notifications for your KUI account.</p>
        </div>
        <div className="page-head-actions">
          <Link to="/profile" className="btn btn-secondary btn-sm">
            <User size={14} /> View profile
          </Link>
        </div>
      </div>

      <div className="settings-grid">
        <Card className="settings-card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 6 }}>Account</h2>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Email</strong>
              <span className="dim">{user.email}</span>
            </div>
            <Badge variant="success">Verified</Badge>
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Password</strong>
              <span className="dim">Last changed 3 months ago</span>
            </div>
            <Button variant="secondary" size="sm" to="/forgot-password">Change password</Button>
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Registration number</strong>
              <span className="dim">{user.regNo}</span>
            </div>
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Leave the club</strong>
              <span className="dim">Ends your membership and hides your profile.</span>
            </div>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>Request removal</Button>
          </div>
        </Card>

        <Card className="settings-card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 6 }}>Appearance</h2>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Theme</strong>
              <span className="dim">Dark is the default. Both themes meet AA contrast.</span>
            </div>
            <button
              type="button"
              className="switch"
              data-on={theme === 'dark'}
              role="switch"
              aria-checked={theme === 'dark'}
              onClick={onToggleTheme}
              aria-label="Toggle dark theme"
            />
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Reduce motion</strong>
              <span className="dim">Follows your system setting automatically.</span>
            </div>
            <Badge variant="outline">Auto</Badge>
          </div>
        </Card>

        <Card className="settings-card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 6 }}>Notifications</h2>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Notification preferences</strong>
              <span className="dim">Choose what arrives by email, in-app or Discord.</span>
            </div>
            <Button variant="secondary" size="sm" to="/notifications" iconRight={<ChevronRight size={14} />}>
              Manage
            </Button>
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Digest</strong>
              <span className="dim">A weekly summary of club activity.</span>
            </div>
            <button
              type="button"
              className="switch"
              data-on="true"
              role="switch"
              aria-checked="true"
              onClick={() => toast('info', 'Saved', 'Weekly digest stays on.')}
              aria-label="Toggle weekly digest"
            />
          </div>
        </Card>

        <Card className="settings-card card-pad-lg">
          <h2 className="h3" style={{ marginBottom: 6 }}>Privacy &amp; security</h2>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Profile visibility</strong>
              <span className="dim">Visible to verified students and club leaders.</span>
            </div>
            <Badge variant="neutral">Community</Badge>
          </div>
          <div className="settings-row">
            <div className="settings-row-text">
              <strong>Two-factor authentication</strong>
              <span className="dim">Adds a second step when signing in.</span>
            </div>
            <Button variant="secondary" size="sm" onClick={() => toast('info', '2FA pending backend', 'Enable once the Laravel API exposes MFA enrollment.')}>
              <ShieldCheck size={13} /> Set up
            </Button>
          </div>
        </Card>
      </div>

      <Card className="settings-card card-pad-lg" style={{ marginTop: 16 }}>
        <h2 className="h3" style={{ marginBottom: 4 }}>Active sessions</h2>
        <p className="dim" style={{ fontSize: '0.78rem', marginBottom: 10 }}>
          Devices currently signed in to your account. Revoking a session signs that device out.
        </p>
        <div className="stack">
          {sessions.map((session) => (
            <div className="settings-row" key={session.id}>
              <div className="inline-flex" style={{ gap: 10 }}>
                <span className="icon-box">{session.device.includes('iPhone') ? <Smartphone size={15} /> : <Laptop size={15} />}</span>
                <div>
                  <strong>{session.device}</strong>
                  <span className="dim">{session.place} · {session.when}</span>
                </div>
              </div>
              {session.current ? (
                <Badge variant="success">This device</Badge>
              ) : (
                <Button variant="ghost" size="sm" onClick={() => revoke(session.id)}>Revoke</Button>
              )}
            </div>
          ))}
        </div>
        <Button variant="danger" size="sm" style={{ marginTop: 14 }} onClick={() => toast('success', 'Signed out elsewhere', 'All other sessions were revoked.')}>
          Sign out everywhere
        </Button>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Request account removal"
        description="This hides your profile and requests deletion. A club administrator must confirm it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={deleteConfirm !== 'DELETE'}
              onClick={() => { setDeleteOpen(false); toast('info', 'Request sent', 'An administrator will confirm the removal.') }}
            >
              Submit request
            </Button>
          </>
        }
      >
        <div className="notice notice-warning" style={{ marginBottom: 12 }}>
          <Lock size={15} />
          <span>Deleting your account removes your profile and content you uploaded. This cannot be undone.</span>
        </div>
        <Field label="Type DELETE to confirm" htmlFor="del-confirm">
          <Input id="del-confirm" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder="DELETE" />
        </Field>
      </Modal>
    </div>
  )
}
