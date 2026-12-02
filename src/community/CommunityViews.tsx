import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, MessageCircle, MessagesSquare, Plus, Search, Send, Users } from 'lucide-react';
import { ApiError } from '../api/client';
import { communityApi, type ApiRecord, type CollectionResponse, type KuiUser } from '../api/endpoints';
import { cancelClubEvent, createClubEvent, eventCategories, eventFormats, toggleClubEventRegistration, updateClubEvent, useClubEvents } from './eventStore';

function itemsFrom<T>(response: CollectionResponse<T>): T[] {
  return Array.isArray(response) ? response : response.results;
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

export function QnaView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', category: 'General', tags: '' });

  const reload = () => {
    setLoading(true);
    void communityApi.questions.list(search, 1)
      .then((response) => setItems(itemsFrom(response)))
      .catch((caught) => setError(errorText(caught, 'Unable to load questions.')))
      .finally(() => setLoading(false));
  };
  useEffect(reload, [search]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      await communityApi.questions.create({
        title: form.title.trim(),
        body: form.body.trim(),
        category: form.category,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setForm({ title: '', body: '', category: 'General', tags: '' });
      setShowForm(false);
      reload();
    } catch (caught) {
      setError(errorText(caught, 'Unable to post this question.'));
    }
  };

  return <CommunityShell title="Academic Q&A" eyebrow="B · COMMUNITY & TEAMS" description="Ask questions, preserve authorship and learn from the community." user={user} search={search} setSearch={setSearch}>
    <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />Ask a question</button>
    {showForm && <form className="workspace-create-form" onSubmit={submit}>
      <label>Question title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label>
      <label>Details<textarea rows={4} value={form.body} onChange={(event) => setForm((value) => ({ ...value, body: event.target.value }))} required /></label>
      <div className="domain-form-grid"><label>Category<select value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}><option>General</option><option>Programming</option><option>Databases</option><option>Networking</option><option>Cybersecurity</option><option>Data Science</option></select></label><label>Tags<input value={form.tags} onChange={(event) => setForm((value) => ({ ...value, tags: event.target.value }))} placeholder="React, algorithms" /></label></div>
      <button className="workspace-primary-button" type="submit">Publish question</button>
    </form>}
    {error && <div className="workspace-api-error">{error}</div>}
    {loading ? <div className="workspace-empty">Loading questions…</div> : <div className="workspace-card-grid">{items.map((question) => <QuestionCard key={question.id} question={question} />)}</div>}
  </CommunityShell>;
}

function QuestionCard({ question }: { question: ApiRecord }) {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<ApiRecord[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const load = async () => {
    setError('');
    try { setAnswers(itemsFrom(await communityApi.questions.answers(question.id))); }
    catch (caught) { setError(errorText(caught, 'Unable to load answers.')); }
  };
  const toggle = () => { const next = !open; setOpen(next); if (next) void load(); };
  return <article className="workspace-record-card"><div className="record-topline"><span className="record-type">{String(question.category || 'QUESTION')}</span><span className="record-state">{String(question.status || 'Open')}</span></div><h3>{String(question.title || question.name)}</h3><p>{String(question.body || question.description)}</p><div className="record-actions"><button onClick={toggle}><MessageCircle size={14} />{open ? 'Hide answers' : 'View answers'}</button></div>{open && <div className="domain-inline-form">{error && <div className="workspace-api-error">{error}</div>}<div>{answers.map((answer) => <p className="project-comment" key={answer.id}><b>{String(answer.author || 'KUI member')}</b>{String(answer.body || answer.description)}</p>)}</div><form onSubmit={async (event) => { event.preventDefault(); try { await communityApi.questions.addAnswer(question.id, body.trim()); setBody(''); await load(); } catch (caught) { setError(errorText(caught, 'Unable to post answer.')); } }}><label>Your answer<textarea rows={3} value={body} onChange={(event) => setBody(event.target.value)} required /></label><button className="workspace-primary-button"><Send size={13} />Post answer</button></form></div>}</article>;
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
  const items = useClubEvents();
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', category: 'Workshop' as typeof eventCategories[number], format: 'Indoor' as typeof eventFormats[number], date: '', time: '', location: '' });
  const canManage = ['Admin', 'Super Admin', 'Leader'].includes(user.role);
  const filtered = items.filter((event) => `${event.title} ${event.description} ${event.category} ${event.format} ${event.location}`.toLowerCase().includes(search.trim().toLowerCase()));
  const clearForm = () => {
    setForm({ title: '', description: '', category: 'Workshop', format: 'Indoor', date: '', time: '', location: '' });
    setEditingId(null);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (editingId) {
      updateClubEvent(editingId, form);
      setNotice('Event updated in this frontend preview.');
    } else {
      createClubEvent(form);
      setNotice('Event published in this frontend preview.');
    }
    clearForm();
    setShowForm(false);
  };
  return <CommunityShell title="Events & announcements" eyebrow="C · CLUB OPERATIONS" description="Discover, publish and register for club activities." user={user} search={search} setSearch={setSearch}>
    {canManage && <button className="workspace-primary-button" onClick={() => { const opening = !showForm; setShowForm(opening); clearForm(); setNotice(''); }}><Plus size={15} />Create event</button>}
    {showForm && <form className="workspace-create-form" onSubmit={submit}><label>Event title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label><label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label><div className="domain-form-grid"><label>Category<select value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value as typeof eventCategories[number] }))}>{eventCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Activity setting<select value={form.format} onChange={(event) => setForm((value) => ({ ...value, format: event.target.value as typeof eventFormats[number] }))}>{eventFormats.map((format) => <option key={format}>{format}</option>)}</select></label><label>Date<input type="date" value={form.date} onChange={(event) => setForm((value) => ({ ...value, date: event.target.value }))} required /></label><label>Time<input type="time" value={form.time} onChange={(event) => setForm((value) => ({ ...value, time: event.target.value }))} required /></label><label>Location<input value={form.location} onChange={(event) => setForm((value) => ({ ...value, location: event.target.value }))} required /></label></div><p className="workspace-form-hint">Changes are kept in this frontend preview session.</p><div><button className="workspace-secondary-button" type="button" onClick={() => { setShowForm(false); clearForm(); }}>Cancel</button><button className="workspace-primary-button">{editingId ? 'Save changes' : 'Publish event'}</button></div></form>}
    {notice && <p className="workspace-notice" role="status">{notice}</p>}
    {!filtered.length && <div className="workspace-empty"><CalendarDays size={24} /><h3>{search.trim() ? 'No matching events' : 'No events available'}</h3><p>{search.trim() ? 'Try another search.' : 'Create an event to add it to the preview.'}</p></div>}
    <div className="workspace-card-grid">{filtered.map((event) => <article className="workspace-record-card" key={event.id}><div className="record-topline"><span className="record-type">{event.category} · {event.format}</span><span className="record-state">{event.status}</span></div><h3>{event.title}</h3><p>{event.description}</p><p>{event.date} · {event.time} · {event.location}</p><p>{event.registrations} registered</p><div className="record-actions"><button className={`event-registration-action${event.registered ? ' is-registered' : ''}`} disabled={event.status === 'Cancelled' && !event.registered} onClick={() => { toggleClubEventRegistration(event.id); setNotice(event.registered ? 'Registration cancelled in this preview.' : 'Registration saved in this preview.'); }}><CalendarDays size={14} />{event.status === 'Cancelled' && !event.registered ? 'Event cancelled' : event.registered ? 'Cancel registration' : 'Register'}</button>{canManage && <><button onClick={() => { setForm({ title: event.title, description: event.description, category: event.category, format: event.format, date: event.date, time: event.time, location: event.location }); setEditingId(event.id); setShowForm(true); setNotice(''); }}>Edit</button><button disabled={event.status === 'Cancelled'} onClick={() => { cancelClubEvent(event.id); setNotice('Event cancelled in this preview.'); }}>Cancel event</button></>}</div></article>)}</div>
  </CommunityShell>;
}

export function ReportsView({ user }: { user: KuiUser }) {
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', target_type: 'resource', target_id: '' });
  const reload = () => void communityApi.reports.list(search, 1).then((response) => setItems(itemsFrom(response))).catch((caught) => setError(errorText(caught, 'Unable to load reports.')));
  useEffect(reload, [search]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await communityApi.reports.create({ ...form, target_id: form.target_id });
      setShowForm(false);
      setForm({ title: '', description: '', target_type: 'resource', target_id: '' });
      reload();
    } catch (caught) { setError(errorText(caught, 'Unable to submit report.')); }
  };
  return <CommunityShell title="Reports & appeals" eyebrow="C · CLUB OPERATIONS" description="Report harmful content and follow moderation decisions." user={user} search={search} setSearch={setSearch}>
    <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={15} />Submit report</button>
    {showForm && <form className="workspace-create-form" onSubmit={submit}><label>Report title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label><label>Details<textarea rows={4} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label><div className="domain-form-grid"><label>Content type<select value={form.target_type} onChange={(event) => setForm((value) => ({ ...value, target_type: event.target.value }))}><option value="resource">Resource</option><option value="project">Project</option><option value="question">Question</option><option value="forum">Forum thread</option><option value="comment">Comment</option><option value="group">Group</option></select></label><label>Content ID<input value={form.target_id} onChange={(event) => setForm((value) => ({ ...value, target_id: event.target.value }))} required /></label></div><button className="workspace-primary-button">Submit report</button></form>}
    {error && <div className="workspace-api-error">{error}</div>}
    <div className="workspace-card-grid">{items.map((report) => <ReportCard key={report.id} report={report} />)}</div>
  </CommunityShell>;
}

function ReportCard({ report }: { report: ApiRecord }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  return <article className="workspace-record-card"><div className="record-topline"><span className="record-type">REPORT</span><span className="record-state">{String(report.status || 'Under review')}</span></div><h3>{String(report.title || 'Reported content')}</h3><p>{String(report.description || report.reason)}</p><form className="domain-inline-form" onSubmit={async (event) => { event.preventDefault(); setError(''); setNotice(''); try { await communityApi.reports.appeal(report.id, reason); setNotice('Appeal submitted for moderator review.'); } catch (caught) { setError(errorText(caught, 'Unable to submit appeal.')); } }}><label>Appeal reason<textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} required /></label><button className="workspace-primary-button">Submit appeal</button>{error && <div className="workspace-api-error">{error}</div>}{notice && <div className="workspace-notice">{notice}</div>}</form></article>;
}
