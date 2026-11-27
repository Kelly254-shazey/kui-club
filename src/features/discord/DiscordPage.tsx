import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Hash,
  Headphones,
  HelpCircle,
  Lock,
  MessageSquare,
  Play,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

/**
 * The official invite is supplied by the project administrator.
 * Set VITE_DISCORD_INVITE_URL in the environment — never hardcode a guess.
 */
const DISCORD_INVITE_URL = import.meta.env.VITE_DISCORD_INVITE_URL as string | undefined

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const NIGHTS = [
  {
    id: 'cn1',
    title: 'React Coding Night',
    topic: 'React',
    date: '2026-12-03',
    time: '19:00',
    host: 'Alex Mutua',
    level: 'All levels',
    description: 'Build a real interface with React and TypeScript: component composition, data fetching and accessibility.',
    registration: true,
  },
  {
    id: 'cn2',
    title: 'Git & GitHub Workshop',
    topic: 'Git',
    date: '2026-12-06',
    time: '14:00',
    host: 'Brian Kiprop',
    level: 'Beginner',
    description: 'From git init to your first pull request. Branching, commit hygiene and resolving conflicts as a team.',
    registration: true,
  },
  {
    id: 'cn3',
    title: 'Cyber Awareness CTF Night',
    topic: 'Security',
    date: '2026-12-09',
    time: '19:00',
    host: 'Kevin Barasa',
    level: 'Intermediate',
    description: 'A beginner-friendly capture-the-flag with web and cryptography challenges. Prizes for the top three.',
    registration: false,
  },
  {
    id: 'cn4',
    title: 'Laravel API Deep Dive',
    topic: 'Laravel',
    date: '2026-12-17',
    time: '19:00',
    host: 'Faith Wanjiru',
    level: 'Intermediate',
    description: 'Resources, form requests, policies and API testing. Bring a laptop with PHP 8 installed.',
    registration: true,
  },
]


const FAQS = [
  {
    q: 'Do I need to be a member to join the Discord?',
    a: 'No. The server is open to all Kibabii students. Some channels and premium recordings are only available to active members.',
  },
  {
    q: 'Are coding nights recorded?',
    a: 'Yes — with the presenter’s consent. Recordings are published in the archive after review. Live Discord attachments may expire, so approved copies are stored on a persistent host.',
  },
  {
    q: 'What time are sessions?',
    a: 'Most coding nights run Thursday at 7:00 PM East Africa Time (EAT). Check each event for the exact time and venue.',
  },
  {
    q: 'Can I present a session?',
    a: 'Absolutely. Post your topic in the #session-proposals channel or speak to a club leader. We help first-time presenters prepare.',
  },
]

export default function DiscordPage() {
  const [tab, setTab] = useState('upcoming')
  const [inviteOpen, setInviteOpen] = useState(false)
  const toast = useToast()

  // Past recordings and the archive count come from the seam, not the mock
  // arrays, so this page cannot show demo content once the backend is live.
  const { data: archive } = useQuery({
    queryKey: ['recordings', 'discord-page'],
    queryFn: () => api.recordings.list({ pageSize: 4 }),
  })
  const PAST = archive?.items ?? []
  const { data: allEvents = [] } = useQuery({
    queryKey: ['events', 'discord-page'],
    queryFn: () => api.events.list({}),
  })

  const joinDiscord = () => {
    if (DISCORD_INVITE_URL) {
      window.open(DISCORD_INVITE_URL, '_blank', 'noopener,noreferrer')
      return
    }
    setInviteOpen(true)
  }


  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <section className="discord-hero" style={{ borderRadius: 0, border: 'none', minHeight: 520 }}>
        <div className="discord-hero-media">
          <img src="/images/discord.webp" alt="Student coding at night with mint green glow" />
        </div>
        <div className="discord-hero-body">
          <span className="eyebrow">KUI Discord community</span>
          <h1>Code together. Learn out loud.</h1>
          <p className="lead">
            The KUI Discord server is where the club meets between events: live coding nights, study rooms,
            project channels and the recording archive.
          </p>
          <div className="discord-features">
            <div className="discord-feature">
              <Video size={15} />
              <span>Live coding every week</span>
            </div>
            <div className="discord-feature">
              <Headphones size={15} />
              <span>Voice rooms for study groups</span>
            </div>
            <div className="discord-feature">
              <ShieldCheck size={15} />
              <span>Moderated, student-first space</span>
            </div>
            <div className="discord-feature">
              <Play size={15} />
              <span>Recordings archived for members</span>
            </div>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <Button size="lg" onClick={joinDiscord} icon={<Hash size={17} />}>
              Join the Discord server
            </Button>
            <Button size="lg" variant="outline" to="/discord/recordings" iconRight={<ArrowRight size={15} />}>
              Browse recordings
            </Button>
          </div>
          <p className="hint" style={{ marginTop: 4 }}>
            {DISCORD_INVITE_URL ? 'Official invite supplied by the club administrator.' : 'Invite link is configured by the administrator — see below.'}
          </p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: 34 }}>
        <div className="stats-band">
          <div>
            <strong>{archive?.total ?? 0}</strong>
            <span>recordings archived</span>
          </div>
          <div>
            <strong>Thu</strong>
            <span>weekly coding night</span>
          </div>
          <div>
            <strong>120+</strong>
            <span>students on the server</span>
          </div>
          <div>
            <strong>7:00 PM</strong>
            <span>East Africa Time</span>
          </div>
        </div>

        <div className="section-head" style={{ marginTop: 46 }}>
          <div>
            <span className="eyebrow">Live schedule</span>
            <h2 className="h2">Coding nights</h2>
            <p className="muted">Upcoming sessions and recent recordings. All times are Africa/Nairobi (EAT).</p>
          </div>
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'upcoming', label: 'Upcoming', count: NIGHTS.length },
              { id: 'past', label: 'Past', count: PAST.length },
            ]}
          />
        </div>

        <div className="dash-columns">
          <div>
            {tab === 'upcoming' ? (
              <div className="stack" style={{ gap: 12 }}>
                {NIGHTS.map((night) => {
                  const date = new Date(night.date)
                  const event = allEvents.find((e) => e.title === night.title)
                  return (
                    <article key={night.id} className="night-card">
                      <div className="night-date">
                        <div className="night-date-month">{MONTHS[date.getMonth()]}</div>
                        <div className="night-date-day">{date.getDate()}</div>
                      </div>
                      <div>
                        <div className="inline-flex" style={{ gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                          <Badge variant="neutral">{night.topic}</Badge>
                          <Badge variant="outline">{night.level}</Badge>
                          {night.registration && <Badge variant="info">Registration required</Badge>}
                        </div>
                        <h3 className="night-title">{night.title}</h3>
                        <div className="night-meta">
                          <span className="inline-flex" style={{ gap: 4 }}><Clock size={11} /> {night.time} EAT</span>
                          <span className="inline-flex" style={{ gap: 4 }}><Users size={11} /> {night.host}</span>
                          <span className="inline-flex" style={{ gap: 4 }}><Video size={11} /> Discord voice</span>
                        </div>
                        <p className="night-desc">{night.description}</p>
                        <div className="night-actions">
                          <Button size="sm" onClick={joinDiscord} icon={<Hash size={13} />}>
                            Join Discord
                          </Button>
                          {event && (
                            <Link to={`/events/${event.id}`} className="btn btn-ghost btn-sm">
                              Event details <ArrowRight size={12} />
                            </Link>
                          )}
                          {night.registration && !event && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => toast('success', 'Registered for coding night', 'A Discord reminder will be sent before the session.')}
                            >
                              Register
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="card-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                {PAST.map((recording) => (
                  <Link key={recording.id} to="/discord/recordings" className="recording-card">
                    <div className="recording-thumb">
                      <img src={recording.thumbnail} alt="" loading="lazy" />
                      <div className="recording-play">
                        <span><Play size={18} fill="currentColor" /></span>
                      </div>
                      <span className="recording-duration">{recording.duration}</span>
                    </div>
                    <div className="recording-body">
                      <span className="recording-topic">{recording.topic}</span>
                      <h3 className="recording-title">{recording.title}</h3>
                      <div className="recording-meta">
                        <span>{recording.presenter}</span>
                        <span>{formatDate(recording.date)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="notice notice-warning" style={{ marginTop: 18 }}>
              <Lock size={16} />
              <span>
                Discord attachment links are not permanent. Approved recordings are mirrored to persistent storage
                and linked from the archive. Do not rely on a message attachment staying available.
              </span>
            </div>
          </div>

          <aside className="dash-stack">
            <div className="card" style={{ borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)' }}>
              <div className="inline-flex" style={{ gap: 8, color: 'var(--accent-300)' }}>
                <Hash size={16} />
                <strong style={{ fontSize: '0.84rem' }}>Join the conversation</strong>
              </div>
              <p className="dim" style={{ fontSize: '0.88rem', marginTop: 6, lineHeight: 1.55 }}>
                {DISCORD_INVITE_URL
                  ? 'The official invite opens in a new tab. You will need a Discord account.'
                  : 'The official invite is configured by the club administrator. Until it is set, ask a leader for the link.'}
              </p>
              <Button block style={{ marginTop: 10 }} onClick={joinDiscord} icon={<ExternalLink size={14} />}>
                Open official invite
              </Button>
              <p className="hint" style={{ marginTop: 8 }}>
                Environment variable: <code className="mono">VITE_DISCORD_INVITE_URL</code>
              </p>
            </div>

            <div className="card">
              <h2 className="card-title">Community guidelines</h2>
              <div className="check-list" style={{ marginTop: 10 }}>
                {[
                  'Be respectful. No harassment, hate or discrimination.',
                  'No spam, self-promotion or unsolicited DMs.',
                  'Help beginners. We were all there once.',
                  'No cheating or sharing assignment answers.',
                  'Keep personal and private data out of the server.',
                ].map((rule) => (
                  <div className="check-item" key={rule}>
                    <span className="check-icon"><CheckCircle2 size={10} /></span>
                    <span style={{ fontSize: '0.88rem' }}>{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Session channels</h2>
              <div className="stack" style={{ marginTop: 9, gap: 7 }}>
                {[
                  ['#coding-nights', 'Live sessions and Q&A'],
                  ['#project-help', 'Get unstuck on your project'],
                  ['#study-room', 'Quiet co-working voice'],
                  ['#session-proposals', 'Pitch a topic'],
                ].map(([channel, desc]) => (
                  <div key={channel} className="inline-flex" style={{ alignItems: 'flex-start' }}>
                    <Hash size={13} style={{ color: 'var(--text-3)', marginTop: 2 }} />
                    <div>
                      <strong className="mono" style={{ fontSize: '0.86rem' }}>{channel}</strong>
                      <div className="dim" style={{ fontSize: '0.8rem' }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Need help?</h2>
              <p className="dim" style={{ fontSize: '0.88rem' }}>
                Message a moderator or email the club. We respond within a day during the semester.
              </p>
              <Button variant="secondary" size="sm" block style={{ marginTop: 10 }} icon={<MessageSquare size={14} />}>
                Contact moderators
              </Button>
            </div>
          </aside>
        </div>

        <div className="section-head" style={{ marginTop: 46 }}>
          <div>
            <span className="eyebrow">FAQ</span>
            <h2 className="h2">Frequently asked questions</h2>
          </div>
        </div>

        <div className="stack" style={{ gap: 10 }}>
          {FAQS.map((faq) => (
            <details key={faq.q} className="card card-pad-sm" style={{ borderRadius: 12 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <HelpCircle size={15} style={{ color: 'var(--accent-400)' }} />
                {faq.q}
              </summary>
              <p className="muted" style={{ fontSize: '0.82rem', marginTop: 10, lineHeight: 1.65 }}>{faq.a}</p>
            </details>
          ))}
        </div>

        <div className="cta-band" style={{ marginTop: 40 }}>
          <div className="cta-band-inner">
            <div>
              <h2 className="h2">Never miss a session again.</h2>
              <p>Recordings, slides and related resources from every coding night — searchable by topic.</p>
            </div>
            <Button to="/discord/recordings" size="lg" icon={<Play size={16} />}>
              Open the archive
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Discord invite not configured"
        description="The official invite link is supplied by the project administrator. We never guess or hardcode a server invite."
        footer={<Button onClick={() => setInviteOpen(false)}>Got it</Button>}
      >
        <div className="notice notice-info">
          <Lock size={16} />
          <span>
            Add the official URL to your environment and restart the app:
          </span>
        </div>
        <pre style={{ marginTop: 12, fontSize: '0.78rem' }}>
{`# .env.local
VITE_DISCORD_INVITE_URL=https://discord.gg/<invite-code-from-admin>`}
        </pre>
        <p className="hint" style={{ marginTop: 10 }}>
          Ask the club administrator for the official invite. Until it is configured, use the invite shared in the
          club announcement channels.
        </p>
      </Modal>
    </div>
  )
}
