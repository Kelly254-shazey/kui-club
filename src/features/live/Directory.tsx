import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { Field, Textarea } from '@/components/ui/Field'
import { useAuth } from '@/auth/AuthContext'
import { formatHttpError, http } from '@/api/http'
import { asList, getDirectoryItem, listDirectory, parsePage, registerForEvent, requestGroupJoin, requestIdeaCollaboration, type DirectoryKind, type RecordData } from '@/api/laravel'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

const labels: Record<DirectoryKind, string> = { resources: 'Academic resources', projects: 'Projects', groups: 'Coding groups', ideas: 'Project ideas', events: 'Upcoming events' }
const ids: Record<DirectoryKind, string> = { resources: 'content_id', projects: 'id', groups: 'group_id', ideas: 'content_id', events: 'event_id' }
const titles: Record<DirectoryKind, string> = { resources: 'title', projects: 'title', groups: 'group_name', ideas: 'idea_title', events: 'title' }
const descriptions: Record<DirectoryKind, string> = { resources: 'description', projects: 'short_description', groups: 'objective', ideas: 'problem_statement', events: 'description' }
function text(v: unknown): string { return typeof v === 'string' || typeof v === 'number' ? String(v) : '' }
function time(v: unknown): string { const s = text(v); const date = new Date(s); return s && !Number.isNaN(date.getTime()) ? date.toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Nairobi' }) + ' EAT' : s }

export function Directory({ kind }: { kind: DirectoryKind }) {
  const [page, setPage] = useState(1)
  const { isAuthenticated } = useAuth()
  const needsSignIn = kind === 'projects' && !isAuthenticated
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ['laravel', kind, page], queryFn: () => listDirectory(kind, page), enabled: !needsSignIn, refetchInterval: 30000, refetchOnWindowFocus: true })
  return <div className="container page">
    <PageHeader
      title={labels[kind]}
      description={needsSignIn ? 'Sign in to view projects; the Laravel project routes require authentication.' : 'Information provided by the club platform.'}
      actions={isAuthenticated && kind === 'resources' ? <Button to="/resources/upload">Share a resource</Button> : isAuthenticated && kind === 'projects' ? <Button to="/projects/new">New project</Button> : undefined}
    />
    {needsSignIn && <Button to="/signin">Sign in to view projects</Button>}
    {isLoading && <Skeleton style={{ height: 100 }} />}
    {error && <ErrorState title={`Could not load ${labels[kind].toLowerCase()}`} message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />}
    {data && !data.items.length && <p className="muted">No items are available.</p>}
    {data && <div className="stack" style={{ gap: 12 }}>{data.items.map(item => {
      const id = text(item[ids[kind]])
      return <article className="card card-pad-lg" key={id}><h2 className="h3"><Link to={`/${kind}/${encodeURIComponent(id)}`}>{text(item[titles[kind]])}</Link></h2>
        {item[descriptions[kind]] != null && <p className="muted">{text(item[descriptions[kind]])}</p>}
        {kind === 'events' && <p>{time(item.starts_at)}{item.venue ? ` · ${text(item.venue)}` : ''}</p>}
      </article>
    })}</div>}
    {data && data.lastPage > 1 && <div className="row" style={{ marginTop: 20 }}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {data.page} of {data.lastPage}</span><Button variant="secondary" disabled={page >= data.lastPage} onClick={() => setPage(page + 1)}>Next</Button></div>}
  </div>
}

export function DirectoryDetail({ kind }: { kind: DirectoryKind }) {
  const { id = '' } = useParams()
  const { isAuthenticated } = useAuth()
  const client = useQueryClient()
  const { busy, error: actionError, message: actionMessage, run } = useAction()
  const [message, setMessage] = useState('')
  const [requestResult, setRequestResult] = useState('')
  const [requestError, setRequestError] = useState('')
  const [working, setWorking] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState('')
  const [commentBody, setCommentBody] = useState('')
  const [score, setScore] = useState('5')
  const needsSignIn = kind === 'projects' && !isAuthenticated
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ['laravel', kind, id], queryFn: () => getDirectoryItem(kind, id), enabled: Boolean(id) && !needsSignIn, refetchInterval: 30000, refetchOnWindowFocus: true })

  const comments = useQuery({
    queryKey: ['laravel', 'project-comments', id],
    queryFn: () => http.get<unknown>(`/projects/${encodeURIComponent(id)}/comments`),
    enabled: kind === 'projects' && Boolean(id) && !needsSignIn,
  })
  const ratings = useQuery({
    queryKey: ['laravel', 'project-ratings', id],
    queryFn: () => http.get<unknown>(`/projects/${encodeURIComponent(id)}/ratings`),
    enabled: kind === 'projects' && Boolean(id) && !needsSignIn,
  })
  const commentItems = comments.data ? asList<RecordData>(comments.data) : []
  const ratingItems = ratings.data ? parsePage<RecordData>(ratings.data).items : []

  const send = async () => {
    setWorking(true); setRequestError(''); setRequestResult('')
    try {
      if (kind === 'events') { const response = await registerForEvent(id); setRequestResult(`Registration status: ${response.data.registration_status}.`) }
      if (kind === 'groups') { const response = await requestGroupJoin(id, message); setRequestResult(`Join request status: ${response.data.status}.`) }
      if (kind === 'ideas') { const response = await requestIdeaCollaboration(id, message); setRequestResult(`Collaboration request status: ${response.data.request_status}.`) }
    } catch (err) { setRequestError(formatHttpError(err, 'Request failed.')) }
    finally { setWorking(false) }
  }

  async function download(attachmentId: unknown) {
    setDownloadUrl('')
    await run(async () => {
      const response = await http.get<{ data: { download_url?: string } }>(`/resources/${encodeURIComponent(id)}/download/${encodeURIComponent(text(attachmentId))}`)
      setDownloadUrl(response.data?.download_url ?? '')
    }, 'Download link generated.')
  }

  async function addComment(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post(`/projects/${encodeURIComponent(id)}/comments`, { body: commentBody })
      setCommentBody('')
      await client.invalidateQueries({ queryKey: ['laravel', 'project-comments', id] })
    }, 'Comment submitted.')
  }

  async function rate(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post(`/projects/${encodeURIComponent(id)}/ratings`, { score: Number(score) })
      await client.invalidateQueries({ queryKey: ['laravel', 'project-ratings', id] })
    }, 'Rating submitted.')
  }

  const versions = kind === 'resources' && data && Array.isArray(data.versions) ? (data.versions as RecordData[]) : []

  return <div className="container page"><Link to={`/${kind}`}>← {labels[kind]}</Link>
    {needsSignIn && <div style={{ marginTop: 20 }}><Button to="/signin">Sign in to view projects</Button></div>}
    {isLoading && <Skeleton style={{ height: 100, marginTop: 20 }} />}
    {error && <ErrorState title="Could not load details" message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />}
    {data && <><PageHeader title={text(data[titles[kind]])} description={text(data[descriptions[kind]])} />
      {kind === 'events' && <div className="card card-pad-lg stack"><p>Starts: {time(data.starts_at)}</p><p>Ends: {time(data.ends_at)}</p>{data.venue != null && <p>Venue: {text(data.venue)}</p>}{data.organizer_name != null && <p>Organiser: {text(data.organizer_name)}</p>}</div>}
      {kind === 'groups' && <div className="card card-pad-lg stack">{data.description != null && <p>{text(data.description)}</p>}{data.leader_name != null && <p>Leader: {text(data.leader_name)}</p>}{data.available_positions != null && <p>Available positions: {text(data.available_positions)}</p>}{isAuthenticated && <Button to={`/groups/${id}/manage`} variant="secondary" size="sm">Manage group</Button>}</div>}
      {kind === 'ideas' && data.proposed_solution != null && <div className="card card-pad-lg"><h2 className="h3">Proposed solution</h2><p>{text(data.proposed_solution)}</p></div>}
      {kind === 'projects' && <div className="card card-pad-lg stack">{data.full_description != null && <p>{text(data.full_description)}</p>}{isAuthenticated && <Button to={`/projects/${id}/edit`} variant="secondary" size="sm">Edit project</Button>}</div>}
      {kind === 'resources' && <div className="card card-pad-lg stack">
        <p>Resource type: {text(data.resource_type)}</p>{data.publication_year != null && <p>Year: {text(data.publication_year)}</p>}
        {versions.length === 0 && <p className="hint">No downloadable versions are available.</p>}
        {versions.map((version, index) => {
          const attachment = version.attachment && typeof version.attachment === 'object' ? (version.attachment as RecordData) : null
          const external = text(version.external_url)
          return <div className="row" key={text(version.version_id) || index}>
            <span>Version {text(version.version_no)}</span>
            {external && <Button href={external} variant="secondary" size="sm">Open external link</Button>}
            {Boolean(attachment?.attachment_id) && <Button variant="secondary" size="sm" disabled={busy} onClick={() => void download(attachment?.attachment_id)}>Get download link</Button>}
            {attachment && <span className="hint">{text(attachment.original_filename)} · {text(attachment.scan_status)}</span>}
          </div>
        })}
        {downloadUrl && <p><a href={downloadUrl} target="_blank" rel="noopener noreferrer">Open signed download</a></p>}
        {isAuthenticated && <Button to="/my/reports" variant="ghost" size="sm">Report this content</Button>}
      </div>}
      {(kind === 'groups' || kind === 'ideas' || (kind === 'events' && data.registration_enabled)) && <div className="card card-pad-lg" style={{ marginTop: 20 }}><h2 className="h3">{kind === 'events' ? 'Registration' : kind === 'groups' ? 'Request to join' : 'Request collaboration'}</h2>
        {!isAuthenticated ? <Button to="/signin">Sign in to continue</Button> : <>{kind !== 'events' && <label>Message <textarea className="input" value={message} onChange={e => setMessage(e.target.value)} maxLength={1500} /></label>}<Button onClick={() => void send()} loading={working} disabled={Boolean(requestResult)}>Submit request</Button></>}
        {requestResult && <p role="status">{requestResult}</p>}{requestError && <p role="alert">{requestError}</p>}</div>}

      {kind === 'projects' && !needsSignIn && <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Comments</h2>
        {comments.isLoading && <Skeleton style={{ height: 60 }} />}
        {comments.error && <ErrorState title="Could not load comments" message={comments.error instanceof Error ? comments.error.message : undefined} onRetry={() => void comments.refetch()} />}
        {Boolean(comments.data) && commentItems.length === 0 && <p className="muted">No comments yet.</p>}
        <div className="stack">{commentItems.map((comment, index) => <article className="card card-pad-lg" key={text(comment.comment_id) || index}><p>{text(comment.body)}</p><p className="hint">{text(comment.commenter)} · {time(comment.created_at)}</p></article>)}</div>
        {isAuthenticated && <form className="card card-pad-lg stack" onSubmit={(event) => void addComment(event)}>
          <Field label="Add a comment" htmlFor="project-comment-body" required>
            <Textarea id="project-comment-body" required maxLength={5000} value={commentBody} onChange={(e) => setCommentBody(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !commentBody}>Post comment</Button></div>
        </form>}
        <h2 className="h2">Ratings</h2>
        {ratings.isLoading && <Skeleton style={{ height: 60 }} />}
        {ratings.error && <ErrorState title="Could not load ratings" message={ratings.error instanceof Error ? ratings.error.message : undefined} onRetry={() => void ratings.refetch()} />}
        {Boolean(ratings.data) && ratingItems.length === 0 && <p className="muted">No ratings yet.</p>}
        <div className="stack">{ratingItems.map((rating, index) => <p className="hint" key={index}>{text(rating.score)} / 5 · {text(rating.feedback)}</p>)}</div>
        {isAuthenticated && <form className="card card-pad-lg stack" onSubmit={(event) => void rate(event)}>
          <Field label="Your rating (1–5)" htmlFor="project-rating-score">
            <input className="select" id="project-rating-score" type="number" min={1} max={5} value={score} onChange={(e) => setScore(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy}>Submit rating</Button></div>
        </form>}
      </section>}
      {!['events', 'groups', 'ideas'].includes(kind) && <ActionFeedback error={actionError} message={actionMessage} />}
    </>}
  </div>
}
