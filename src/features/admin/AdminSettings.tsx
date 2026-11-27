import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Info, Save, ShieldCheck } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Field, Input, Select } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'

const FLAGS = [
  { key: 'payments', label: 'Payments & membership', desc: 'Allow plan checkout and payment confirmation.' },
  { key: 'premium', label: 'Premium content gating', desc: 'Lock resources flagged premium behind membership.' },
  { key: 'discordArchive', label: 'Discord recording archive', desc: 'Publish the recording archive on /discord/recordings.' },
  { key: 'registrations', label: 'Event registration', desc: 'Allow students to register for events.' },
  { key: 'uploads', label: 'Student uploads', desc: 'Allow resource uploads while review queue is open.' },
]

export default function AdminSettings() {
  const toast = useToast()
  const [clubName, setClubName] = useState('KUI Informatics Club')
  const [supportEmail, setSupportEmail] = useState('club@kui.ac.ke')
  const [discordInvite, setDiscordInvite] = useState('')
  const [recordingHost, setRecordingHost] = useState('YouTube (approved channel)')
  const [flags, setFlags] = useState<Record<string, boolean>>({
    payments: true,
    premium: true,
    discordArchive: true,
    registrations: true,
    uploads: true,
  })

  useEffect(() => {
    const stored = import.meta.env.VITE_DISCORD_INVITE_URL as string | undefined
    if (stored) setDiscordInvite(stored)
  }, [])

  const save = () => {
    if (discordInvite && !/^https:\/\/discord\.gg\//.test(discordInvite)) {
      toast('error', 'Invalid invite URL', 'Discord invites start with https://discord.gg/.')
      return
    }
    toast('success', 'Settings saved', 'Changes apply on the next request. Secrets never belong here.')
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Configuration"
        title="Club settings"
        description="Only settings the backend supports. Secrets, tokens and keys are never stored or displayed here."
        actions={
          <Button onClick={save} icon={<Save size={15} />}>
            Save settings
          </Button>
        }
      />

      <div className="dash-columns">
        <div className="dash-stack">
          <div className="admin-card">
            <h2 className="h3" style={{ marginBottom: 14 }}>Club identity</h2>
            <div className="form-grid">
              <Field label="Club name" htmlFor="set-club">
                <Input id="set-club" value={clubName} onChange={(e) => setClubName(e.target.value)} />
              </Field>
              <Field label="Support email" htmlFor="set-email">
                <Input id="set-email" type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="admin-card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Discord &amp; recordings</h2>
            <p className="dim" style={{ fontSize: '0.78rem', marginBottom: 14 }}>
              The invite URL is the only Discord value stored. Bot tokens live in the backend secret store, never
              in the frontend.
            </p>
            <div className="stack">
              <Field
                label="Official Discord invite URL"
                htmlFor="set-discord"
                hint="Must start with https://discord.gg/. Leave empty until the administrator supplies it."
              >
                <Input
                  id="set-discord"
                  value={discordInvite}
                  onChange={(e) => setDiscordInvite(e.target.value)}
                  placeholder="https://discord.gg/…"
                />
              </Field>
              <Field label="Approved recording host" htmlFor="set-host" hint="Discord attachments are not permanent. Mirror approved recordings here.">
                <Select id="set-host" value={recordingHost} onChange={(e) => setRecordingHost(e.target.value)}>
                  <option>YouTube (approved channel)</option>
                  <option>Google Drive (club-owned)</option>
                  <option>Vimeo (club account)</option>
                  <option>Self-hosted object storage</option>
                </Select>
              </Field>
            </div>
          </div>

          <div className="admin-card">
            <h2 className="h3" style={{ marginBottom: 6 }}>Feature flags</h2>
            <p className="dim" style={{ fontSize: '0.78rem', marginBottom: 8 }}>
              Ship risky modules dark and switch them on when the backend is ready.
            </p>
            {FLAGS.map((flag) => (
              <div className="settings-row" key={flag.key}>
                <div className="settings-row-text">
                  <strong>{flag.label}</strong>
                  <span>{flag.desc}</span>
                </div>
                <button
                  type="button"
                  className="switch"
                  data-on={flags[flag.key]}
                  role="switch"
                  aria-checked={flags[flag.key]}
                  aria-label={flag.label}
                  onClick={() => setFlags((prev) => ({ ...prev, [flag.key]: !prev[flag.key] }))}
                />
              </div>
            ))}
          </div>

          <div className="admin-card">
            <h2 className="h3" style={{ marginBottom: 8 }}>Danger zone</h2>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Maintenance mode</strong>
                <span>Show a maintenance page to non-admin users.</span>
              </div>
              <Button variant="danger" size="sm" onClick={() => toast('info', 'Not available in demo', 'Maintenance mode is controlled by the backend.')}>
                Enable
              </Button>
            </div>
            <div className="settings-row">
              <div className="settings-row-text">
                <strong>Export club data</strong>
                <span>Download a CSV of users and memberships.</span>
              </div>
              <Button variant="secondary" size="sm" onClick={() => toast('info', 'Export queued', 'You will receive an email when it is ready.')}>
                Request export
              </Button>
            </div>
          </div>
        </div>

        <aside className="dash-stack">
          <div className="admin-card">
            <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
              <ShieldCheck size={16} />
              <h2 className="h3">Security notes</h2>
            </div>
            <div className="check-list" style={{ marginTop: 10 }}>
              {[
                'Never paste Discord bot tokens, database passwords or API keys here.',
                'The frontend is not the authorization boundary — Laravel enforces every permission.',
                'Recording links must point to approved, persistent storage.',
                'Student Discord credentials are never requested or stored.',
              ].map((item) => (
                <div className="check-item" key={item}>
                  <span className="check-icon"><ShieldCheck size={10} /></span>
                  <span style={{ fontSize: '0.88rem' }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-card">
            <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)', marginBottom: 8 }}>
              <Info size={16} />
              <h2 className="h3">Environment</h2>
            </div>
            <div className="stack" style={{ gap: 7 }}>
              <div className="settings-row" style={{ padding: '5px 0' }}>
                <span className="dim" style={{ fontSize: '0.84rem' }}>API base</span>
                <Badge variant="outline">/api/v1</Badge>
              </div>
              <div className="settings-row" style={{ padding: '5px 0' }}>
                <span className="dim" style={{ fontSize: '0.84rem' }}>Auth mode</span>
                <Badge variant="outline">Cookie session</Badge>
              </div>
              <div className="settings-row" style={{ padding: '5px 0' }}>
                <span className="dim" style={{ fontSize: '0.84rem' }}>Database</span>
                <Badge variant="outline">MySQL 8.4</Badge>
              </div>
            </div>
            <p className="hint" style={{ marginTop: 10 }}>
              Configuration is loaded from environment variables. See the handoff notes for the full list.
            </p>
          </div>

          <div className="admin-card">
            <h2 className="card-title">Handoff</h2>
            <p className="dim" style={{ fontSize: '0.88rem' }}>
              Read the API integration notes before wiring the live backend. Endpoint names and payloads are
              documented as dependencies, not guesses.
            </p>
            <Link to="/admin" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 10 }}>
              Back to overview
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
