import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatHttpError, http } from '@/api/http'
import { parsePage } from '@/api/laravel'
import { useAuth } from '@/auth/AuthContext'
import { useForumLive } from '@/realtime/LiveUpdates'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'

type Thread = { thread_id: number; thread_title: string; thread_description: string | null; author: string | null }
type Post = { post_id: number; post_body: string; author: string | null; published_at: string | null }

function Pagination({ page, last, setPage }: { page: number; last: number; setPage: (page: number) => void }) {
  return last <= 1 ? null : <div className="row" style={{ marginTop: 20 }}><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page} of {last}</span><Button variant="secondary" disabled={page >= last} onClick={() => setPage(page + 1)}>Next</Button></div>
}
export function ForumList() {
  const { isAuthenticated, can } = useAuth()
  const live = useForumLive()
  const [page, setPage] = useState(1)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const list = useQuery({ queryKey: ['laravel', 'forum', page], queryFn: () => http.get<unknown>(`/discussions/forum?page=${page}`), enabled: isAuthenticated, refetchInterval: 30000, refetchOnWindowFocus: true })
  const threads = list.data ? parsePage<Thread>(list.data) : null
  async function create(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const response = await http.post<{ data: { thread_id: number } }>('/discussions/threads', { thread_type: 'forum', thread_title: title, thread_description: description || null })
      navigate(`/forums/${response.data.thread_id}`)
    } catch (err) { setError(formatHttpError(err, 'Could not create the discussion.')) }
    finally { setBusy(false) }
  }
  return <div className="container page"><PageHeader title="Club forums" description="Discuss ideas with other club members." />
    {isAuthenticated && <p className="hint">{live ? 'Live updates connected.' : 'Updates refresh automatically.'}</p>}
    {!isAuthenticated && <Button to="/signin">Sign in to view discussions</Button>}
    {list.isLoading && <Skeleton style={{ height: 100 }} />}
    {list.error && <ErrorState title="Could not load discussions" message={list.error instanceof Error ? list.error.message : undefined} onRetry={() => void list.refetch()} />}
    {threads && <><div className="stack">{threads.items.map(thread => <article className="card card-pad-lg" key={thread.thread_id}><h2 className="h3"><Link to={`/forums/${thread.thread_id}`}>{thread.thread_title}</Link></h2>{thread.thread_description && <p>{thread.thread_description}</p>}{thread.author && <p className="hint">By {thread.author}</p>}</article>)}</div>{threads.items.length === 0 && <p>No discussions are available.</p>}<Pagination page={page} last={threads.lastPage} setPage={setPage} /></>}
    {isAuthenticated && can('comment') && <form className="card card-pad-lg stack" onSubmit={event => void create(event)} style={{ marginTop: 24 }}><h2 className="h3">Start a discussion</h2>
      <Field label="Title" htmlFor="forum-title" required><Input id="forum-title" required maxLength={300} value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Description" htmlFor="forum-description"><Textarea id="forum-description" value={description} onChange={e => setDescription(e.target.value)} /></Field>
      {error && <p role="alert">{error}</p>}<div><Button type="submit" loading={busy} disabled={busy}>Create discussion</Button></div>
    </form>}
  </div>
}
export function ForumDetail() {
  const { id = '' } = useParams()
  const { isAuthenticated, can } = useAuth()
  const live = useForumLive()
  const [page, setPage] = useState(1)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const client = useQueryClient()
  const posts = useQuery({ queryKey: ['laravel', 'forum-posts', id, page], queryFn: () => http.get<unknown>(`/discussions/threads/${encodeURIComponent(id)}/posts?page=${page}`), enabled: isAuthenticated && Boolean(id), refetchInterval: 30000, refetchOnWindowFocus: true })
  const replies = posts.data ? parsePage<Post>(posts.data) : null
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(''); setError('')
    try {
      await http.post(`/discussions/threads/${encodeURIComponent(id)}/posts`, { post_body: body })
      setBody(''); setMessage('Your reply was submitted.'); await client.invalidateQueries({ queryKey: ['laravel', 'forum-posts', id] })
    } catch (err) { setError(formatHttpError(err, 'Could not submit your reply.')) }
    finally { setBusy(false) }
  }
  return <div className="container page"><Link to="/forums">← Club forums</Link><PageHeader title="Discussion" />
    {isAuthenticated && <p className="hint">{live ? 'Live updates connected.' : 'Updates refresh automatically.'}</p>}
    {!isAuthenticated && <Button to="/signin">Sign in to view this discussion</Button>}
    {posts.isLoading && <Skeleton style={{ height: 100 }} />}
    {posts.error && <ErrorState title="Could not load this discussion" message={posts.error instanceof Error ? posts.error.message : undefined} onRetry={() => void posts.refetch()} />}
    {replies && <><div className="stack">{replies.items.map(post => <article className="card card-pad-lg" key={post.post_id}><p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{post.post_body}</p>{post.author && <p className="hint">By {post.author}</p>}</article>)}</div>{replies.items.length === 0 && <p>No replies yet.</p>}<Pagination page={page} last={replies.lastPage} setPage={setPage} />
      {can('comment') && <form className="card card-pad-lg stack" onSubmit={event => void submit(event)} style={{ marginTop: 24 }}><Field label="Your reply" htmlFor="forum-reply" required><Textarea id="forum-reply" required value={body} onChange={e => setBody(e.target.value)} /></Field>{message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}<div><Button type="submit" loading={busy} disabled={busy}>Submit reply</Button></div></form>}</>}
  </div>
}
