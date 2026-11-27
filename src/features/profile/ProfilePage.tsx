import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, BookOpen, FolderKanban, MapPin, MessageCircle, Pencil, Settings, Users } from 'lucide-react'
import { api } from '@/api'
import { useAuth } from '@/auth/AuthContext'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { Modal } from '@/components/ui/Modal'
import { Field, Input } from '@/components/ui/Field'
import { TagInput } from '@/components/ui/TagInput'
import { ResourceCard } from '@/components/domain/ResourceCard'
import { ProjectCard } from '@/components/domain/ProjectCard'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'

export default function ProfilePage() {
  const { user, isMember } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('resources')
  const [editOpen, setEditOpen] = useState(false)
  const [bio, setBio] = useState(user?.bio ?? '')
  const [skills, setSkills] = useState(user?.skills ?? [])

  const { data: dashboard, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => api.dashboard(user),
  })

  if (!user) return null

  return (
    <div className="container page">
      <div className="profile-card">
        <div className="profile-head">
          <Avatar name={user.name} size="xl" tone="mint" online />
          <div className="profile-info" style={{ flex: 1 }}>
            <div className="inline-flex" style={{ gap: 8, flexWrap: 'wrap' }}>
              <h1 className="h1" style={{ fontSize: 'clamp(1.4rem, 3vw, 2rem)' }}>{user.name}</h1>
              {user.accountStatus === 'active' && <BadgeCheck size={18} style={{ color: 'var(--accent-400)' }} />}
            </div>
            <p>
              {user.regNo} · {user.department} · {user.year}
            </p>
            <div className="profile-badges">
              <Badge variant="neutral">{user.roles.includes('admin') ? 'Administrator' : user.roles.includes('trusted_contributor') ? 'Trusted contributor' : 'Student'}</Badge>
              <Badge variant={isMember ? 'gold' : 'outline'}>{isMember ? 'Member' : 'Free account'}</Badge>
              <Badge variant="success">Verified email</Badge>
            </div>
          </div>
          <div className="page-head-actions">
            <Button variant="secondary" icon={<Pencil size={15} />} onClick={() => setEditOpen(true)}>
              Edit profile
            </Button>
            <Button variant="ghost" icon={<Settings size={15} />} to="/settings">
              Settings
            </Button>
          </div>
        </div>

        <p className="muted" style={{ maxWidth: 720, lineHeight: 1.7 }}>{bio || user.bio}</p>

        <div className="row" style={{ gap: 6 }}>
          {skills.map((skill) => (
            <span key={skill} className="tag">{skill}</span>
          ))}
        </div>

        <div className="meta-grid meta-grid-4">
          <div className="meta-item"><span>Resources</span><strong>{dashboard?.myResources.length ?? 0}</strong></div>
          <div className="meta-item"><span>Projects</span><strong>{dashboard?.myProjects.length ?? 0}</strong></div>
          <div className="meta-item"><span>Groups</span><strong>{dashboard?.myGroups.length ?? 0}</strong></div>
          <div className="meta-item"><span>Joined</span><strong>{formatDate(user.joinedAt)}</strong></div>
        </div>
      </div>

      <div style={{ marginTop: 22 }}>
        <Tabs
          value={tab}
          onChange={setTab}
          ariaLabel="Profile sections"
          items={[
            { id: 'resources', label: 'Resources', icon: <BookOpen size={13} />, count: dashboard?.myResources.length ?? 0 },
            { id: 'projects', label: 'Projects', icon: <FolderKanban size={13} />, count: dashboard?.myProjects.length ?? 0 },
            { id: 'groups', label: 'Groups', icon: <Users size={13} />, count: dashboard?.myGroups.length ?? 0 },
            { id: 'activity', label: 'Activity', icon: <MessageCircle size={13} /> },
          ]}
        />

        <div style={{ marginTop: 18 }}>
          <h2 className="sr-only">{['resources', 'projects', 'groups', 'activity'].includes(tab) ? tab.charAt(0).toUpperCase() + tab.slice(1) : 'Profile'}</h2>
          {isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : (
            isLoading && <Skeleton style={{ height: 240 }} />
          )}

          {tab === 'resources' && dashboard && (
            dashboard.myResources.length > 0 ? (
              <div className="stack">
                {dashboard.myResources.map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} showStatus />
                ))}
              </div>
            ) : (
              <EmptyState title="No resources yet" message="Upload notes or a past paper to help other students." action={<Button to="/resources/upload" size="sm">Upload resource</Button>} />
            )
          )}

          {tab === 'projects' && dashboard && (
            dashboard.myProjects.length > 0 ? (
              <div className="card-grid">
                {dashboard.myProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <EmptyState title="No projects yet" message="Share what you are building with the club." action={<Button to="/projects/new" size="sm">Share a project</Button>} />
            )
          )}

          {tab === 'groups' && dashboard && (
            dashboard.myGroups.length > 0 ? (
              <div className="stack">
                {dashboard.myGroups.map((group) => (
                  <div key={group.id} className="admin-card" style={{ padding: 14 }}>
                    <div className="inline-flex" style={{ width: '100%' }}>
                      <Avatar name={group.leader.name} tone="blue" />
                      <div style={{ marginLeft: 10 }}>
                        <strong style={{ fontSize: '0.86rem' }}>{group.name}</strong>
                        <div className="dim" style={{ fontSize: '0.84rem' }}>{group.meeting}</div>
                      </div>
                      <Badge variant="outline" style={{ marginLeft: 'auto' }}>{group.members.length}/{group.capacity}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No groups yet" message="Join a coding group and find your team." action={<Button to="/groups" size="sm">Find a group</Button>} />
            )
          )}

          {tab === 'activity' && dashboard && (
            <div className="card card-pad-lg">
              <div className="activity-list">
                {dashboard.recentActivity.map((item) => (
                  <div className="activity-item" key={item.id}>
                    <span className="activity-dot" />
                    <span className="activity-text">{item.text}</span>
                    <span className="activity-time">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="notice notice-info" style={{ marginTop: 24 }}>
        <MapPin size={16} />
        <span>
          Your profile is visible to other verified students. Email and phone are only shown to club administrators.
        </span>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit profile"
        description="Changes are visible to the community immediately."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={() => { setEditOpen(false); toast('success', 'Profile updated', 'Your changes are live.') }}>Save changes</Button>
          </>
        }
      >
        <div className="stack">
          <Field label="Bio" htmlFor="pe-bio">
            <textarea id="pe-bio" className="textarea" style={{ minHeight: 100 }} value={bio} onChange={(e) => setBio(e.target.value)} />
          </Field>
          <Field label="Skills" htmlFor="pe-skills" hint="Press Enter after each skill.">
            <TagInput id="pe-skills" value={skills} onChange={setSkills} placeholder="React, Laravel…" />
          </Field>
          <div className="form-grid">
            <Field label="Phone" htmlFor="pe-phone">
              <Input id="pe-phone" defaultValue={user.phone ?? ''} placeholder="+254 712 345 678" />
            </Field>
            <Field label="Year" htmlFor="pe-year">
              <Input id="pe-year" defaultValue={user.year} />
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  )
}
