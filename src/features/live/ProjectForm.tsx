import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { asList, text, unwrap, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback, BackLink } from './shared'
import { useAction } from './useAction'

const STATUSES = ['showcase', 'prototype', 'in_progress', 'completed', 'archived']

/**
 * POST /api/v1/projects (create) and PUT /api/v1/projects/{id} (edit).
 * Editing also exposes publish, media list, media upload and media delete.
 */
export default function ProjectForm() {
  const { id = '' } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [title, setTitle] = useState('')
  const [shortDescription, setShortDescription] = useState('')
  const [fullDescription, setFullDescription] = useState('')
  const [sourceCodeUrl, setSourceCodeUrl] = useState('')
  const [demonstrationUrl, setDemonstrationUrl] = useState('')
  const [technologies, setTechnologies] = useState('')
  const [projectStatus, setProjectStatus] = useState('in_progress')
  const [collaborationOpen, setCollaborationOpen] = useState(false)
  const [seekingTesters, setSeekingTesters] = useState(false)
  const [createdId, setCreatedId] = useState('')
  const [mediaFile, setMediaFile] = useState<File | null>(null)
  const [mediaCaption, setMediaCaption] = useState('')

  const project = useQuery({
    queryKey: ['laravel', 'project-form', id],
    queryFn: () => http.get<unknown>(`/projects/${encodeURIComponent(id)}`),
    enabled: editing,
  })
  const projectId = createdId || id
  const media = useQuery({
    queryKey: ['laravel', 'project-media', projectId],
    queryFn: () => http.get<unknown>(`/projects/${encodeURIComponent(projectId)}/media`),
    enabled: Boolean(projectId),
  })

  useEffect(() => {
    if (!editing || !project.data) return
    const record = unwrap<RecordData>(project.data)
    setTitle(text(record.title))
    setShortDescription(text(record.short_description))
    setFullDescription(text(record.full_description))
    setSourceCodeUrl(text(record.source_code_url))
    setDemonstrationUrl(text(record.demonstration_url))
    setProjectStatus(text(record.project_status) || 'in_progress')
    setCollaborationOpen(record.collaboration_open === true || record.collaboration_open === 1)
    setSeekingTesters(record.seeking_testers === true || record.seeking_testers === 1)
    if (Array.isArray(record.technologies)) {
      setTechnologies((record.technologies as RecordData[]).map((t) => text(t.name)).filter(Boolean).join(', '))
    }
  }, [editing, project.data])

  const technologyList = technologies.split(',').map((value) => value.trim()).filter(Boolean).slice(0, 30)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const payload: RecordData = {
      project_title: title,
      short_description: shortDescription || null,
      full_description: fullDescription || null,
      source_code_url: sourceCodeUrl || null,
      demonstration_url: demonstrationUrl || null,
      collaboration_open: collaborationOpen,
      seeking_testers: seekingTesters,
      technologies: technologyList,
    }
    if (editing) payload.project_status = projectStatus
    await run(async () => {
      if (editing) {
        await http.put(`/projects/${encodeURIComponent(id)}`, payload)
      } else {
        const result = await http.post<{ data: RecordData }>('/projects', payload)
        const created = unwrap<RecordData>(result)
        const nextId = text(created?.id ?? created?.content_id)
        if (nextId) setCreatedId(nextId)
      }
      await client.invalidateQueries({ queryKey: ['laravel', 'projects'] })
    }, editing ? 'Project updated.' : 'Project created.')
  }

  async function publish() {
    await run(async () => {
      await http.post(`/projects/${encodeURIComponent(projectId)}/publish`)
      await client.invalidateQueries({ queryKey: ['laravel', 'project-form', projectId] })
    }, 'Publication request processed.')
  }

  async function uploadMedia(event: FormEvent) {
    event.preventDefault()
    if (!mediaFile || !projectId) return
    const form = new FormData()
    form.append('file', mediaFile)
    if (mediaCaption) form.append('caption', mediaCaption)
    await run(async () => {
      await http.form('POST', `/projects/${encodeURIComponent(projectId)}/media`, form)
      setMediaFile(null)
      setMediaCaption('')
      await client.invalidateQueries({ queryKey: ['laravel', 'project-media', projectId] })
    }, 'Media uploaded.')
  }

  async function removeMedia(mediaId: unknown) {
    await run(async () => {
      await http.delete(`/projects/${encodeURIComponent(projectId)}/media/${encodeURIComponent(text(mediaId))}`)
      await client.invalidateQueries({ queryKey: ['laravel', 'project-media', projectId] })
    }, 'Media removed.')
  }

  const mediaItems = media.data ? asList<RecordData>(media.data) : []

  return (
    <div className="container page">
      <BackLink to="/projects">← Projects</BackLink>
      <PageHeader
        title={editing ? 'Edit project' : 'New project'}
        description={editing ? 'PUT /api/v1/projects/{id} — only the owner can change it.' : 'POST /api/v1/projects creates a real project.'}
      />
      {editing && project.isLoading && <Skeleton style={{ height: 120 }} />}
      {editing && project.error && (
        <ErrorState title="Could not load this project" message={project.error instanceof Error ? project.error.message : undefined} onRetry={() => void project.refetch()} />
      )}
      <form className="card card-pad-lg stack" onSubmit={(event) => void submit(event)}>
        <Field label="Project title" htmlFor="project-form-title" required>
          <Input id="project-form-title" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Short description" htmlFor="project-form-short">
          <Textarea id="project-form-short" maxLength={1000} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
        </Field>
        <Field label="Full description" htmlFor="project-form-full">
          <Textarea id="project-form-full" value={fullDescription} onChange={(e) => setFullDescription(e.target.value)} />
        </Field>
        <Field label="Source code URL" htmlFor="project-form-source">
          <Input id="project-form-source" type="url" maxLength={1000} value={sourceCodeUrl} onChange={(e) => setSourceCodeUrl(e.target.value)} />
        </Field>
        <Field label="Demonstration URL" htmlFor="project-form-demo">
          <Input id="project-form-demo" type="url" maxLength={1000} value={demonstrationUrl} onChange={(e) => setDemonstrationUrl(e.target.value)} />
        </Field>
        <Field label="Technologies" htmlFor="project-form-tech" hint="Comma separated, up to 30 names.">
          <Input id="project-form-tech" value={technologies} onChange={(e) => setTechnologies(e.target.value)} />
        </Field>
        {editing && (
          <Field label="Project status" htmlFor="project-form-status">
            <Select id="project-form-status" value={projectStatus} onChange={(e) => setProjectStatus(e.target.value)}>
              {STATUSES.map((status) => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
            </Select>
          </Field>
        )}
        <label><input type="checkbox" checked={collaborationOpen} onChange={(e) => setCollaborationOpen(e.target.checked)} /> Open to collaboration</label>
        <label><input type="checkbox" checked={seekingTesters} onChange={(e) => setSeekingTesters(e.target.checked)} /> Seeking testers</label>
        <ActionFeedback error={error} message={message} />
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy}>{editing ? 'Save project' : 'Create project'}</Button>
          {projectId && <Button variant="secondary" disabled={busy} onClick={() => void publish()}>Request publication</Button>}
          {projectId && <Button variant="ghost" onClick={() => navigate(`/projects/${projectId}`)}>View project</Button>}
          {createdId && !editing && <Button variant="secondary" onClick={() => navigate(`/projects/${createdId}/edit`, { replace: true })}>Continue editing</Button>}
        </div>
      </form>

      {projectId && (
        <section className="stack" style={{ marginTop: 28 }}>
          <h2 className="h2">Project media</h2>
          <p className="hint">
            Uploads are scanned before they appear here. No malware-scan worker is configured in this
            backend, so newly uploaded images may remain quarantined and invisible until a reviewed
            scanner releases them. The list below is only what Laravel reports as available.
          </p>
          {media.isLoading && <Skeleton style={{ height: 60 }} />}
          {media.error && <ErrorState title="Could not load media" message={media.error instanceof Error ? media.error.message : undefined} onRetry={() => void media.refetch()} />}
          {Boolean(media.data) && mediaItems.length === 0 && <p className="muted">No available media yet.</p>}
          <div className="stack">
            {mediaItems.map((item, index) => (
              <article className="card card-pad-lg" key={text(item.id) || index}>
                <p>{text(item.caption) || 'Untitled media'}</p>
                <Button size="sm" variant="danger" disabled={busy} onClick={() => void removeMedia(item.id)}>Remove</Button>
              </article>
            ))}
          </div>
          <form className="card card-pad-lg stack" onSubmit={(event) => void uploadMedia(event)}>
            <Field label="Image or video" htmlFor="project-media-file" required>
              <Input id="project-media-file" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4" onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)} />
            </Field>
            <Field label="Caption" htmlFor="project-media-caption">
              <Input id="project-media-caption" maxLength={300} value={mediaCaption} onChange={(e) => setMediaCaption(e.target.value)} />
            </Field>
            <div><Button type="submit" loading={busy} disabled={busy || !mediaFile}>Upload media</Button></div>
          </form>
        </section>
      )}
    </div>
  )
}
