import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useAuth } from '@/auth/AuthContext'
import { formatHttpError } from '@/api/http'
import { getDirectoryItem, listDirectory, registerForEvent, requestGroupJoin, requestIdeaCollaboration, type DirectoryKind } from '@/api/laravel'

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
    <PageHeader title={labels[kind]} description={needsSignIn ? 'Sign in to view projects; the Laravel project routes require authentication.' : 'Information provided by the club platform.'} />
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
  const [message, setMessage] = useState('')
  const [result, setResult] = useState('')
  const [actionError, setActionError] = useState('')
  const [working, setWorking] = useState(false)
  const needsSignIn = kind === 'projects' && !isAuthenticated
  const { data, error, isLoading, refetch } = useQuery({ queryKey: ['laravel', kind, id], queryFn: () => getDirectoryItem(kind, id), enabled: Boolean(id) && !needsSignIn, refetchInterval: 30000, refetchOnWindowFocus: true })
  const send = async () => {
    setWorking(true); setActionError(''); setResult('')
    try {
      if (kind === 'events') { const response = await registerForEvent(id); setResult(`Registration status: ${response.data.registration_status}.`) }
      if (kind === 'groups') { const response = await requestGroupJoin(id, message); setResult(`Join request status: ${response.data.status}.`) }
      if (kind === 'ideas') { const response = await requestIdeaCollaboration(id, message); setResult(`Collaboration request status: ${response.data.request_status}.`) }
    } catch (err) { setActionError(formatHttpError(err, 'Request failed.')) }
    finally { setWorking(false) }
  }
  return <div className="container page"><Link to={`/${kind}`}>← {labels[kind]}</Link>
    {needsSignIn && <div style={{ marginTop: 20 }}><Button to="/signin">Sign in to view projects</Button></div>}
    {isLoading && <Skeleton style={{ height: 100, marginTop: 20 }} />}
    {error && <ErrorState title="Could not load details" message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />}
    {data && <><PageHeader title={text(data[titles[kind]])} description={text(data[descriptions[kind]])} />
      {kind === 'events' && <div className="card card-pad-lg stack"><p>Starts: {time(data.starts_at)}</p><p>Ends: {time(data.ends_at)}</p>{data.venue != null && <p>Venue: {text(data.venue)}</p>}{data.organizer_name != null && <p>Organiser: {text(data.organizer_name)}</p>}</div>}
      {kind === 'groups' && <div className="card card-pad-lg stack">{data.description != null && <p>{text(data.description)}</p>}{data.leader_name != null && <p>Leader: {text(data.leader_name)}</p>}{data.available_positions != null && <p>Available positions: {text(data.available_positions)}</p>}</div>}
      {kind === 'ideas' && data.proposed_solution != null && <div className="card card-pad-lg"><h2 className="h3">Proposed solution</h2><p>{text(data.proposed_solution)}</p></div>}
      {kind === 'projects' && data.full_description != null && <div className="card card-pad-lg"><p>{text(data.full_description)}</p></div>}
      {kind === 'resources' && <div className="card card-pad-lg"><p>Resource type: {text(data.resource_type)}</p>{data.publication_year != null && <p>Year: {text(data.publication_year)}</p>}<p>Downloads are not yet connected in this frontend.</p></div>}
      {(kind === 'groups' || kind === 'ideas' || (kind === 'events' && data.registration_enabled)) && <div className="card card-pad-lg" style={{ marginTop: 20 }}><h2 className="h3">{kind === 'events' ? 'Registration' : kind === 'groups' ? 'Request to join' : 'Request collaboration'}</h2>
        {!isAuthenticated ? <Button to="/signin">Sign in to continue</Button> : <>{kind !== 'events' && <label>Message <textarea className="input" value={message} onChange={e => setMessage(e.target.value)} maxLength={1500} /></label>}<Button onClick={send} loading={working} disabled={Boolean(result)}>Submit request</Button></>}
        {result && <p role="status">{result}</p>}{actionError && <p role="alert">{actionError}</p>}</div>}
    </>}
  </div>
}
