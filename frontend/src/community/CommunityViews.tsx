import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, MessagesSquare, Plus, Search, Users } from 'lucide-react';
import { ApiError } from '../api/client';
import { collectionItems, communityApi, moderationApi, type ApiRecord, type CollectionResponse, type KuiUser } from '../api/endpoints';
import { apiGet } from '../api/client';

function itemsFrom<T>(response: CollectionResponse<T>): T[] {
  return collectionItems(response);
}

function errorText(error: unknown, fallback: string) {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

function CommunityShell({
  title, eyebrow, description, user, search, setSearch, children,
}: {
  title: string;
  eyebrow: string;
  description: string;
  user?: KuiUser;
  search?: string;
  setSearch?: (value: string) => void;
  children: React.ReactNode;
}) {
  return <section className="workspace-module">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
      {user && <span className="record-state">Signed in as {user.name}</span>}
    </div>
    {setSearch && <div className="domain-list-controls"><label className="domain-search"><Search size={16} /><input value={search || ''} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}…`} /></label></div>}
    {children}
  </section>;
}

export function ForumsView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', category: 'General' });
  const reload = () => void communityApi.forums.list(search, 1).then((response) => setItems(itemsFrom(response))).catch((caught) => setError(errorText(caught, 'Unable to load forums.')));
  useEffect(reload, [search]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await communityApi.forums.create(form); setShowForm(false); setForm({ title: '', body: '', category: 'General' }); reload(); }
    catch (caught) { setError(errorText(caught, 'Unable to create thread.')); }
  };
  return <CommunityShell title="Forums" eyebrow="B · COMMUNITY & TEAMS" description="Course, technology and club discussions." user={user} search={search} setSearch={setSearch}>
    <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />New thread</button>
    {showForm && <form className="workspace-create-form" onSubmit={submit}><label>Thread title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label><label>Message<textarea rows={4} value={form.body} onChange={(event) => setForm((value) => ({ ...value, body: event.target.value }))} required /></label><label>Category<select value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}><option>General</option><option>Courses</option><option>Technology</option><option>Club</option></select></label><button className="workspace-primary-button">Publish thread</button></form>}
    {error && <div className="workspace-api-error">{error}</div>}
    <div className="workspace-card-grid">{items.map((thread) => <ForumThread key={thread.id} thread={thread} />)}</div>
  </CommunityShell>;
}

function ForumThread({ thread }: { thread: ApiRecord }) {
  const [open, setOpen] = useState(false);
  const [replies, setReplies] = useState<ApiRecord[]>([]);
  const [body, setBody] = useState('');
  const load = async () => setReplies(itemsFrom(await communityApi.forums.replies(thread.id)));
  const toggle = () => { const next = !open; setOpen(next); if (next) void load(); };
  return <article className="workspace-record-card"><div className="record-topline"><span className="record-type">{String(thread.category || 'FORUM')}</span><span className="record-state">{String(thread.status || 'Active')}</span></div><h3>{String(thread.title || thread.name)}</h3><p>{String(thread.body || thread.description)}</p><div className="record-actions"><button onClick={toggle}><MessagesSquare size={14} />{open ? 'Hide replies' : 'Open discussion'}</button></div>{open && <div className="domain-inline-form">{replies.map((reply) => <p className="project-comment" key={reply.id}><b>{String(reply.author || 'KUI member')}</b>{String(reply.body || reply.description)}</p>)}</div>}<form className="domain-inline-form" onSubmit={async (event) => { event.preventDefault(); await communityApi.forums.addReply(thread.id, body); setBody(''); await load(); }}><label>Reply<textarea rows={2} value={body} onChange={(event) => setBody(event.target.value)} required /></label><button className="workspace-primary-button">Post reply</button></form></article>;
}

export function GroupsView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', technologies: '', capacity: 5 });
  const reload = () => void communityApi.groups.list(search, 1).then((response) => setItems(itemsFrom(response))).catch((caught) => setError(errorText(caught, 'Unable to load groups.')));
  useEffect(reload, [search]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await communityApi.groups.create({ title: form.title, description: form.description, technologies: form.technologies.split(',').map((item) => item.trim()).filter(Boolean), capacity: form.capacity }); setShowForm(false); reload(); }
    catch (caught) { setError(errorText(caught, 'Unable to create group.')); }
  };
  return <CommunityShell title="Coding groups & teams" eyebrow="B · COMMUNITY & TEAMS" description="Discover teams by interest and submit join requests." user={user} search={search} setSearch={setSearch}>
    <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />Create group</button>
    {showForm && <form className="workspace-create-form" onSubmit={submit}><label>Group name<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label><label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label><div className="domain-form-grid"><label>Technologies<input value={form.technologies} onChange={(event) => setForm((value) => ({ ...value, technologies: event.target.value }))} placeholder="React, Python" /></label><label>Team capacity<input type="number" min={1} max={100} value={form.capacity} onChange={(event) => setForm((value) => ({ ...value, capacity: Number(event.target.value) }))} /></label></div><button className="workspace-primary-button">Submit group</button></form>}
    {error && <div className="workspace-api-error">{error}</div>}
    <div className="workspace-card-grid">{items.map((group) => <article className="workspace-record-card" key={group.id}><div className="record-topline"><span className="record-type">CODING GROUP</span><span className="record-state">{String(group.status || 'Open')}</span></div><h3>{String(group.title || group.name)}</h3><p>{String(group.description)}</p><div className="record-actions"><button onClick={async () => { try { await communityApi.groups.join(group.id, 'I would like to join this group.'); setError('Join request submitted.'); } catch (caught) { setError(errorText(caught, 'Unable to submit join request.')); } }}><Users size={14} />Request to join</button></div></article>)}</div>
  </CommunityShell>;
}

export function EventsView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', event_type: 'workshop', starts_at: '', ends_at: '', venue: '', visibility: 'public', registration_enabled: true, capacity: '' });
  const canManage = user.permissions?.includes('events.manage') === true;
  const reload = () => communityApi.events.list(search, 1).then((response) => setItems(itemsFrom(response))).catch((caught) => setError(errorText(caught, 'Unable to load events.')));
  useEffect(() => { void reload(); }, [search]);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    try {
      const created = await communityApi.events.create({ ...form, capacity: form.capacity ? Number(form.capacity) : undefined });
      const eventRecord = created as ApiRecord & { data?: { event_id?: number | string }; event_id?: number | string };
      const eventId = eventRecord.data?.event_id || eventRecord.event_id || eventRecord.id;
      if (eventId) {
        await communityApi.events.publish(String(eventId));
        setNotice('Event published.');
      } else {
        setNotice('Event was created, but the API did not return an event ID for publishing.');
      }
      setShowForm(false); await reload();
    } catch (caught) { setError(errorText(caught, 'Unable to create event.')); }
  };
  return <CommunityShell title="Events & announcements" eyebrow="C · CLUB OPERATIONS" description="Discover, publish and register for club activities." user={user} search={search} setSearch={setSearch}>
    {canManage && <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />Create event</button>}
    {showForm && <form className="workspace-create-form" onSubmit={(event) => void submit(event)}><label>Event title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label><label>Description<textarea value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} /></label><label>Type<select value={form.event_type} onChange={(event) => setForm((value) => ({ ...value, event_type: event.target.value }))}>{['hackathon','coding_night','workshop','seminar','talk','competition','group_discussion','forum','other'].map((type) => <option key={type} value={type}>{type}</option>)}</select></label><div className="domain-form-grid"><label>Starts<input type="datetime-local" value={form.starts_at} onChange={(event) => setForm((value) => ({ ...value, starts_at: event.target.value }))} required /></label><label>Ends<input type="datetime-local" value={form.ends_at} onChange={(event) => setForm((value) => ({ ...value, ends_at: event.target.value }))} required /></label><label>Venue<input value={form.venue} onChange={(event) => setForm((value) => ({ ...value, venue: event.target.value }))} /></label><label>Capacity<input type="number" min="1" value={form.capacity} onChange={(event) => setForm((value) => ({ ...value, capacity: event.target.value }))} /></label></div><button className="workspace-primary-button">Save draft</button></form>}
    {notice && <p className="workspace-notice" role="status">{notice}</p>}{error && <div className="workspace-api-error">{error}</div>}
    {!items.length && !error && <div className="workspace-empty"><CalendarDays size={24} /><h3>No published public events</h3></div>}
    <div className="workspace-card-grid">{items.map((item) => { const eventId = String(item.event_id || item.id || ''); return <article className="workspace-record-card" key={eventId}><span className="record-state">{String(item.status || '')}</span><h3>{String(item.title || '')}</h3><p>{String(item.description || '')}</p><p>{String(item.starts_at || '')} · {String(item.venue || '')}</p><button onClick={() => void communityApi.events.register(eventId).then(() => setNotice('Event registration submitted.')).catch((caught) => setError(errorText(caught, 'Unable to register.')))}>Register</button></article>; })}</div>
  </CommunityShell>;
}

export function ReportView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: '', reason_code: 'other', target_id: '' });
  const canReview = user.permissions?.includes('moderation.review') || ['Admin', 'Super Admin'].includes(user.role);
  const reload = () => void (canReview ? moderationApi.reports().then((response) => setItems(itemsFrom(response))) : Promise.resolve()).catch((caught) => setError(errorText(caught, 'Unable to load moderation reports.')));
  useEffect(reload, [search, canReview]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await communityApi.reports.create({ content_id: Number(form.target_id), reason_code: form.reason_code, details: form.description });
      setShowForm(false);
      setForm({ description: '', reason_code: 'other', target_id: '' });
      reload();
    } catch (caught) { setError(errorText(caught, 'Unable to submit report.')); }
  };
  return <CommunityShell title="Reports & appeals" eyebrow="C · CLUB OPERATIONS" description="Report harmful content and follow moderation decisions." user={user} search={search} setSearch={setSearch}>
    <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />Submit report</button>
    {showForm && <form className="workspace-create-form" onSubmit={submit}><label>Reason<select value={form.reason_code} onChange={(event) => setForm((value) => ({ ...value, reason_code: event.target.value }))}>{['copyright','spam','misinformation','harassment','personal_data','unsafe_file','incorrect_material','duplicate','other'].map((reason) => <option key={reason}>{reason}</option>)}</select></label><label>Details<textarea rows={4} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label><label>Content ID<input type="number" min="1" value={form.target_id} onChange={(event) => setForm((value) => ({ ...value, target_id: event.target.value }))} required /></label><button className="workspace-primary-button">Submit report</button></form>}
    {error && <div className="workspace-api-error">{error}</div>}
    {canReview ? <div className="workspace-card-grid">{items.map((report) => <article className="workspace-record-card" key={String(report.report_id || report.id)}><span className="record-state">{String(report.status || 'Submitted')}</span><h3>{String(report.reason_code || 'Content report')}</h3><p>{String(report.details || '')}</p><div className="record-actions">{(['restrict','remove','restore','reject'] as const).map((action) => <button key={action} onClick={() => void moderationApi.act(Number(report.content_id), Number(report.report_id || report.id), action).then(reload).catch((caught) => setError(errorText(caught, 'Unable to apply moderation action.')))}>{action}</button>)}</div></article>)}</div> : <div className="workspace-empty">Your submitted reports are not listed because the API has no student report history endpoint. You can submit a report above.</div>}
  </CommunityShell>;
}

function ReportCard({ report }: { report: ApiRecord }) {
  return <article className="workspace-record-card"><h3>{String(report.title || 'Reported content')}</h3></article>;
}
