import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowUpRight, Bell, BookOpen, CalendarDays, CheckCircle2, ChevronRight,
  Code2, Download, GraduationCap, Home, Lightbulb, MessagesSquare, Plus,
  Search, Settings, Shield, UserCircle, Users,
} from 'lucide-react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Auth from './Auth';
import AccessGate from './components/guards/AccessGate';
import Navbar from './components/layout/Navbar';
import Sidebar, { type WorkspaceNavItem } from './components/layout/Sidebar';
import { ProjectIdeasView, ProjectShowcaseView, ResourceLibraryView } from './domainA/DomainAViews';
import PublicSite from './PublicSite';
import { ApiError, apiGet, apiPatch } from './api/client';
import {
  adminApi, collections, leaderApi, membershipApi, recordApi,
  type ApiCollection, type ApiRecord, type KuiUser, type UserRole,
} from './api/endpoints';
import { useAuth } from './context/AuthContext';
import { EventsView, ForumsView, GroupsView, ReportView } from './community/CommunityViews';
import { registerClubEvent } from './community/eventStore';
import { useScrollDirection } from './useScrollDirection';

type WorkspacePage =
  | 'home' | 'library' | 'projects' | 'ideas' | 'forums' | 'groups'
  | 'events' | 'membership' | 'notifications' | 'profile' | 'moderation' | 'admin' | 'settings';

const workspaceNav: WorkspaceNavItem[] = [
  { id: 'home', label: 'Dashboard', path: '/app', icon: Home },
  { id: 'library', label: 'Resource library', path: '/app/resources', icon: BookOpen },
  { id: 'projects', label: 'Project showcase', path: '/app/projects', icon: Code2 },
  { id: 'ideas', label: 'Project ideas', path: '/app/ideas', icon: Lightbulb },
  { id: 'forums', label: 'Forums', path: '/app/forums', icon: MessagesSquare },
  { id: 'groups', label: 'Coding groups', path: '/app/groups', icon: Users },
  { id: 'events', label: 'Events', path: '/app/events', icon: CalendarDays },
  { id: 'membership', label: 'Membership', path: '/app/membership', icon: GraduationCap },
  { id: 'notifications', label: 'Notifications', path: '/app/notifications', icon: Bell },
  { id: 'profile', label: 'Profile', path: '/app/profile', icon: UserCircle },
  { id: 'moderation', label: 'Reports & appeals', path: '/app/reports', icon: Shield },
  { id: 'admin', label: 'Admin dashboard', path: '/app/admin', icon: Settings, roles: ['Admin', 'Super Admin'] },
  { id: 'settings', label: 'Settings', path: '/app/settings', icon: Settings },
];

const details: Record<WorkspacePage, { title: string; description: string }> = {
  home: { title: 'Your KUI workspace', description: 'Learn together. Build boldly.' },
  library: { title: 'Academic resource library', description: 'Find lecture notes, past papers and shared learning materials.' },
  projects: { title: 'Project showcase', description: 'Explore projects built by students across the KUI community.' },
  ideas: { title: 'Project ideas', description: 'Share opportunities and find the collaborators to build them.' },
  forums: { title: 'Forums', description: 'Take part in course, technology and club discussions.' },
  groups: { title: 'Coding groups & teams', description: 'Find study circles, hackathon teams and project groups.' },
  events: { title: 'Events & announcements', description: 'Discover club activities and reserve your place.' },
  membership: { title: 'Membership & payments', description: 'Manage your KUI membership and view your current access.' },
  notifications: { title: 'Notifications', description: 'Your updates, invitations and activity.' },
  profile: { title: 'My profile', description: 'Manage your identity and contributions in the KUI community.' },
  moderation: { title: 'Reports & appeals', description: 'Report harmful content or follow up on a moderation decision.' },
  admin: { title: 'Admin operations', description: 'Manage platform operations according to your assigned role.' },
  settings: { title: 'Settings', description: 'Manage your workspace preferences.' },
};

const collectionsForPage: Partial<Record<WorkspacePage, ApiCollection>> = {
  forums: collections.forums,
  groups: collections.groups,
  events: collections.events,
  notifications: collections.notifications,
  moderation: collections.reports,
};

function pageForPath(path: string): WorkspacePage {
  const matched = workspaceNav.find((item) => item.path === path);
  if (matched) return matched.id as WorkspacePage;
  return path === '/app/settings' ? 'settings' : 'home';
}

export default function App() {
  const { user, loading } = useAuth();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading) return <div className="auth-loading">Loading your KUI workspace…</div>;

  return (
    <Routes>
      <Route path="/" element={<PublicSite page="home" />} />
      <Route path="/about" element={<PublicSite page="about" />} />
      <Route path="/resources" element={<PublicSite page="resources" />} />
      <Route path="/events" element={<PublicSite page="events" />} />
      <Route path="/projects" element={<PublicSite page="projects" />} />
      <Route path="/membership" element={<PublicSite page="membership" />} />
      <Route path="/contact" element={<PublicSite page="contact" />} />
      <Route path="/login" element={user ? <Navigate to="/app" replace /> : <AuthRoute mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/app" replace /> : <AuthRoute mode="register" />} />
      <Route path="/verify-email" element={<AuthRoute mode="verify" />} />
      <Route path="/reset-password" element={<AuthRoute mode="reset" />} />
      <Route path="/app/*" element={user ? <Workspace user={user} /> : <Navigate to="/login" replace state={{ from: location }} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function AuthRoute({ mode }: { mode: 'login' | 'register' | 'verify' | 'reset' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as { from?: { pathname?: unknown }; registerEventId?: unknown; passwordResetComplete?: unknown } | null;
  const requestedPath = routeState?.from?.pathname;
  const registerEventId = typeof routeState?.registerEventId === 'string' ? routeState.registerEventId : '';
  const destination = typeof requestedPath === 'string' && /^\/app(?:\/|$)/.test(requestedPath) ? requestedPath : '/app';
  return <Auth key={location.pathname} initialMode={mode} initialSuccess={routeState?.passwordResetComplete === true ? 'Password successfully updated. Sign in with your new password.' : ''} pendingEventRegistration={Boolean(registerEventId)} onAuthenticated={() => {
    if (registerEventId) {
      registerClubEvent(registerEventId);
      navigate('/events', { replace: true });
      return;
    }
    navigate(destination, { replace: true });
  }} />;
}

function Workspace({ user }: { user: KuiUser }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const page = pageForPath(location.pathname);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('kui-theme') === 'dark');
  const [unread, setUnread] = useState(0);
  const headerHidden = useScrollDirection();

  useEffect(() => {
    if (page !== 'notifications') {
      void recordApi.list(collections.notifications).then((response) => {
        const items = Array.isArray(response) ? response : response.results;
        setUnread(items.filter((item) => item.is_read !== true).length);
      }).catch(() => undefined);
    }
  }, [page]);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('kui-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const visibleNav = workspaceNav.filter(({ roles }) => !roles || (roles.includes(user.role)));
  const activePage = details[page];

  return (
    <div className={`workspace ${dark ? 'workspace-dark' : ''}`}>
      <Sidebar items={visibleNav} currentPage={page} userName={user.name} userRole={user.role} unread={unread} open={menuOpen} onClose={() => setMenuOpen(false)} onSignOut={() => { logout(); navigate('/'); }} />
      <main className="workspace-main">
        <Navbar title={activePage.title} userRole={user.role} unread={unread} query={query} dark={dark} hidden={headerHidden} onQueryChange={setQuery} onThemeToggle={() => setDark((value) => !value)} onMenuOpen={() => setMenuOpen(true)} />
        <div className="workspace-content">
          <Routes>
            <Route index element={<Dashboard user={user} />} />
            <Route path="resources" element={<ResourceLibraryView query={query} user={user} />} />
            <Route path="projects" element={<ProjectShowcaseView query={query} user={user} />} />
            <Route path="ideas" element={<ProjectIdeasView query={query} user={user} />} />
            <Route path="forums" element={<ForumsView user={user} />} />
            <Route path="groups" element={<><GroupsView user={user} />{['Leader', 'Admin', 'Super Admin'].includes(user.role) && <GroupReviewPanel />}</>} />
            <Route path="events" element={<EventsView user={user} />} />
            <Route path="membership" element={<MembershipView />} />
            <Route path="notifications" element={<CollectionView page="notifications" query={query} />} />
            <Route path="profile" element={<ProfileView user={user} />} />
            <Route path="reports" element={<ReportView user={user} />} />
            <Route path="admin" element={<AccessGate user={user} roles={['Admin', 'Super Admin']}><AdminView /></AccessGate>} />
            <Route path="settings" element={<SettingsView onTheme={setDark} />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function Dashboard({ user }: { user: KuiUser }) {
  return <>
    <section className="workspace-welcome"><div><span className="workspace-eyebrow">WELCOME TO YOUR COMMUNITY</span><h2>Hi {user.name}, let’s make something matter.</h2><p>Learn with peers, explore opportunities and build at your own pace.</p></div><Link className="workspace-primary-button" to="/app/projects">Explore projects <ArrowUpRight size={16} /></Link></section>
    <div className="workspace-stat-grid"><WorkspaceStat icon={BookOpen} label="Resources" endpoint="/resources/" /><WorkspaceStat icon={Code2} label="Projects" endpoint="/projects/" /><WorkspaceStat icon={Users} label="Coding groups" endpoint="/groups/" /><WorkspaceStat icon={CalendarDays} label="Upcoming events" endpoint="/events/" /></div>
    <div className="workspace-section-heading"><div><span className="workspace-eyebrow">GET INVOLVED</span><h2>Choose your next step</h2></div></div>
    <div className="workspace-shortcuts">{workspaceNav.slice(1, 8).map(({ id, label, path, icon: Icon }) => <Link className="workspace-shortcut" key={id} to={path}><span><Icon size={20} /></span><b>{label}</b><ArrowUpRight size={16} /></Link>)}</div>
  </>;
}

function WorkspaceStat({ icon: Icon, label, endpoint }: { icon: typeof BookOpen; label: string; endpoint: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => { void apiGet<unknown>(endpoint).then((response) => setCount(Array.isArray(response) ? response.length : Number((response as { count?: number }).count ?? 0))).catch(() => setCount(null)); }, [endpoint]);
  return <article className="workspace-stat-card"><span><Icon size={19} /></span><small>{label}</small><strong>{count === null ? '—' : count}</strong><em>Live from KUI</em></article>;
}

function CollectionView({ page, query }: { page: WorkspacePage; query: string }) {
  const collection = collectionsForPage[page]!;
  const [items, setItems] = useState<ApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ title: '', description: '' });
  const pageInfo = details[page];
  const isNotifications = page === 'notifications';

  const reload = async () => {
    const response = await recordApi.list(collection);
    setItems(Array.isArray(response) ? response : response.results);
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    recordApi.list(collection)
      .then((response) => active && setItems(Array.isArray(response) ? response : response.results))
      .catch((caught: unknown) => active && setError(caught instanceof ApiError ? caught.message : 'Unable to load records from the API.'))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [collection]);

  const filtered = useMemo(() => items.filter((item) => {
    const searchable = `${item.title || item.name || ''} ${item.description || ''} ${item.category || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
    return searchable.includes(query.toLowerCase());
  }), [items, query]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setNotice('');
    try {
      if (page === 'library' && collection.upload) {
        const input = (event.currentTarget as HTMLFormElement).elements.namedItem('resource-file') as HTMLInputElement | null;
        const file = input?.files?.[0];
        if (!file) throw new Error('Choose a resource file before uploading.');
        const data = new FormData();
        data.append('title', form.title);
        data.append('description', form.description);
        data.append('file', file);
        await recordApi.upload(collection, data);
      } else {
        await recordApi.create(collection, form);
      }
      setShowForm(false);
      setForm({ title: '', description: '' });
      setNotice('Submitted successfully.');
      await reload();
    } catch (caught) {
      setNotice(caught instanceof ApiError || caught instanceof Error ? caught.message : 'Submission failed.');
    } finally { setSubmitting(false); }
  };

  const markAllRead = async () => {
    setNotice('');
    try {
      await recordApi.markAllRead();
      await reload();
    } catch (caught) {
      setNotice(caught instanceof ApiError ? caught.message : 'Unable to mark notifications as read.');
    }
  };

  return <section className="workspace-module">
    <div className="workspace-module-heading"><div><span className="workspace-eyebrow">{isNotifications ? 'YOUR INBOX' : 'KUI COMMUNITY'}</span><h2>{pageInfo.title}</h2><p>{pageInfo.description}</p></div>
      {isNotifications ? <button className="workspace-secondary-button" onClick={markAllRead}>Mark all read</button> : <button className="workspace-primary-button" onClick={() => setShowForm((value) => !value)}><Plus size={16} />{page === 'library' ? 'Upload resource' : page === 'moderation' ? 'Submit a report' : 'Create new'}</button>}
    </div>
    {notice && <p className="workspace-notice" role="status">{notice}</p>}
    {showForm && <form className="workspace-create-form" onSubmit={submit}>
      <label>{page === 'moderation' ? 'Report title' : 'Title'}<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label>
      <label>Details<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label>
      {page === 'library' && <label>Resource file<input type="file" name="resource-file" accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.png,.jpg,.jpeg" required /></label>}
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit'}</button></div>
    </form>}
    {loading && <div className="workspace-empty">Loading from the KUI API…</div>}
    {!loading && error && <div className="workspace-api-error" role="alert">{error}</div>}
    {!loading && !error && !filtered.length && <div className="workspace-empty"><Search size={24} /><h3>{query.trim() ? 'Item not found' : 'No matching content'}</h3><p>{query.trim() ? `“${query.trim()}” does not match any available items.` : `New and published ${page} will appear here when available.`}</p></div>}
    {!loading && !error && filtered.length > 0 && <div className="workspace-card-grid">{filtered.map((item) => <article className="workspace-record-card" key={item.id}>
      <div className="record-topline"><span className="record-type">{String(item.category || page.toUpperCase())}</span><span className="record-state">{String(item.status || 'Published')}</span></div>
      <h3>{String(item.title || item.name || 'KUI community update')}</h3><p>{String(item.description || 'Details will be shared soon.')}</p>
      <div className="record-tags">{(item.tags || []).map((tag) => <span key={tag}>{tag}</span>)}</div>
      <div className="record-actions"><small>{String(item.author || item.created_at || '')}</small>
      </div>
    </article>)}</div>}
  </section>;
}

function MembershipView() {
  const [plans, setPlans] = useState<ApiRecord[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    void membershipApi.plans()
      .then((nextPlans) => {
        setPlans(Array.isArray(nextPlans) ? nextPlans : []);
      }).catch((caught: unknown) => setError(caught instanceof ApiError ? caught.message : 'Unable to load membership information.'));
  }, []);
  const checkout = async (id: string | number) => {
    try {
      const phoneNumber = window.prompt('Enter the phone number to use for payment (for example, 07XXXXXXXX):');
      if (!phoneNumber) return;
      const { checkout_url } = await membershipApi.checkout(id, phoneNumber);
      if (!checkout_url) throw new Error('The API did not return a checkout URL.');
      window.location.assign(checkout_url);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to start checkout.'); }
  };
  return <section className="workspace-module"><div className="workspace-membership-banner"><div><span className="workspace-eyebrow">MEMBERSHIP PLANS</span><h2>Choose your membership</h2><p>Payment status is confirmed through your membership provider.</p></div><GraduationCap size={42} /></div>{error && <div className="workspace-api-error">{error}</div>}<div className="workspace-card-grid">{plans.map((plan) => <article className="workspace-record-card" key={plan.id}><span className="record-type">MEMBERSHIP PLAN</span><h3>{String(plan.name || plan.title || 'Plan')}</h3><p>{String(plan.description || '')}</p><strong>{String(plan.price || '')}</strong><button className="workspace-primary-button" onClick={() => void checkout(plan.id)}>Continue to secure checkout <ArrowUpRight size={15} /></button></article>)}</div></section>;
}

function ProfileView({ user }: { user: KuiUser }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [notice, setNotice] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    try { await apiPatch<KuiUser>('/users/profile', { first_name: name.trim().split(/\s+/, 2)[0], last_name: name.trim().split(/\s+/, 2)[1] }); setNotice('Profile saved.'); }
    catch (caught) { setNotice(caught instanceof Error ? caught.message : 'Unable to update profile.'); }
  };
  return <section className="workspace-module"><h2>My profile</h2><form className="workspace-create-form" onSubmit={submit}><label>Full name<input value={name} onChange={(event) => setName(event.target.value)} required /></label><label>University email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Department<input value={user.department || ''} readOnly /></label><button className="workspace-primary-button">Save profile</button>{notice && <p>{notice}</p>}</form></section>;
}

function AdminView() {
  const [users, setUsers] = useState<ApiRecord[]>([]);
  const [departments, setDepartments] = useState<ApiRecord[]>([]);
  const [reports, setReports] = useState<ApiRecord[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    void Promise.all([adminApi.users(), adminApi.departments(), adminApi.reports()])
      .then(([directory, approvedDepartments, moderationReports]) => {
        setUsers(directory);
        setDepartments(approvedDepartments);
        setReports(Array.isArray(moderationReports) ? moderationReports : moderationReports.results);
      }).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Unable to load admin data.'));
  }, []);
  const [notice, setNotice] = useState('');
  const perform = async (operation: () => Promise<unknown>, success: string) => {
    try { await operation(); setNotice(success); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'The administrative action failed.'); }
  };
  return <section className="workspace-module"><span className="workspace-eyebrow">ADMIN / SUPER ADMIN</span>{error && <div className="workspace-api-error">{error}</div>}{notice && <p className="workspace-notice">{notice}</p>}
    <h2>Role assignments</h2><div className="workspace-card-grid">{users.map((user) => <article className="workspace-record-card" key={user.id}><h3>{String(user.name || user.email || user.id)}</h3><p>{String(user.role || 'Student')}</p><select aria-label={`Role for ${user.name || user.id}`} defaultValue="" onChange={(event) => void adminApi.grantRole(user.id, event.target.value).catch((caught) => setError(caught instanceof Error ? caught.message : 'Role update failed.'))}><option value="" disabled>Select role</option><option value="student">Student</option><option value="trusted_contributor">Trusted</option><option value="group_leader">Leader</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option></select></article>)}</div>
    <h2>Department approvals</h2><div className="workspace-card-grid">{departments.map((department) => <article className="workspace-record-card" key={department.id}><h3>{String(department.name || department.title || 'Department')}</h3><p>{String(department.status || 'Awaiting approval')}</p><button className="workspace-secondary-button" onClick={() => void perform(() => adminApi.approveDepartment(department.id), 'Department approved.')}>Approve department</button></article>)}</div>
    <h2>Reports & moderation</h2><div className="workspace-card-grid">{reports.map((report) => <article className="workspace-record-card" key={report.id}><h3>{String(report.title || 'Reported content')}</h3><p>{String(report.description || report.reason || '')}</p><div className="record-actions"><button onClick={() => void perform(() => adminApi.moderate(String(report.content_id || ''), report.id, 'restrict'), 'Report restricted.')}>Restrict</button><button onClick={() => void perform(() => adminApi.moderate(String(report.content_id || ''), report.id, 'remove'), 'Report removed.')}>Remove</button><button onClick={() => void perform(() => adminApi.moderate(String(report.content_id || ''), report.id, 'restore'), 'Report decision restored.')}>Restore</button></div></article>)}</div>
  </section>;
}

function GroupReviewPanel() {
  const [requests, setRequests] = useState<ApiRecord[]>([]);
  const [error, setError] = useState('');
  const [groupId, setGroupId] = useState('');
  const reload = () => groupId.trim() ? leaderApi.joinRequests(groupId.trim())
    .then((response) => setRequests(Array.isArray(response) ? response : response.results))
    .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Unable to load group join requests.')) : Promise.resolve();
  const review = async (id: string | number, decision: 'approve' | 'reject') => {
    try { await leaderApi.reviewJoinRequest(id, decision); await reload(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to review this request.'); }
  };
  return <section className="workspace-module"><span className="workspace-eyebrow">LEADER WORKSPACE</span><h2>Group join requests</h2><form onSubmit={(event) => { event.preventDefault(); void reload(); }}><label>Group ID<input value={groupId} onChange={(event) => setGroupId(event.target.value)} required /></label><button className="workspace-secondary-button">Load requests</button></form>{error && <div className="workspace-api-error">{error}</div>}{requests.length ? <div className="workspace-card-grid">{requests.map((request) => <article className="workspace-record-card" key={request.id}><h3>{String(request.user_name || request.name || 'Student')}</h3><p>{String(request.message || request.group_name || 'Join request')}</p><div className="record-actions"><button onClick={() => void review(request.id, 'approve')}>Approve</button><button onClick={() => void review(request.id, 'reject')}>Decline</button></div></article>)}</div> : !error && groupId && <div className="workspace-empty">No pending join requests.</div>}</section>;
}

function SettingsView({ onTheme }: { onTheme: (dark: boolean) => void }) {
  const [theme, setTheme] = useState(localStorage.getItem('kui-theme') || 'light');
  return <section className="workspace-module"><h2>Workspace settings</h2><label className="workspace-setting-row">Appearance<select value={theme} onChange={(event) => { const next = event.target.value; setTheme(next); onTheme(next === 'dark'); }}><option value="light">Light</option><option value="dark">Dark</option></select></label><div className="workspace-setting-row"><span><b>Account details</b><small>Update name and email from your profile.</small></span><Link to="/app/profile">Manage profile <ChevronRight size={15} /></Link></div></section>;
}
