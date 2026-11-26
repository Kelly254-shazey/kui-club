import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownToLine, ArrowUpRight, Bell, BookOpen, Check, ChevronLeft, ChevronRight,
  CloudUpload, Code2, Database, ExternalLink, FileText, HardDrive, Lightbulb, MessageSquare,
  Plus, Search, Send, ShieldAlert, Star, Users, X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { domainAApi, type ApiRecord, type CollectionResponse, type CollaborationRequest, type ProjectComment, type ProjectIdea, type ProjectRecord, type ResourceRecord } from '../api/endpoints';
import { ApiError } from '../api/client';
import type { KuiUser } from '../api/endpoints';
import { useDomainPage } from './useDomainPage';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const resourceExtensions = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'mp4', 'png', 'jpg', 'jpeg', 'webp']);
const imageExtensions = new Set(['png', 'jpg', 'jpeg', 'webp']);

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
}

function strings(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') return value.split(',').map((item) => item.trim()).filter(Boolean);
  return [];
}

function safeHttpUrl(value: unknown): string {
  const candidate = text(value).trim();
  if (!candidate) return '';
  try {
    const url = new URL(candidate);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : '';
  } catch {
    return '';
  }
}

function validateFile(file: File, extensions: Set<string>): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  if (!extensions.has(extension)) return 'This file type is not supported.';
  if (file.size > MAX_UPLOAD_BYTES) return 'Files must be 25 MB or smaller.';
  return null;
}

function fileSize(bytes: unknown): string {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return '';
  return size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`;
}

function ownedBy(record: ApiRecord, user: KuiUser): boolean {
  const ownerId = record.owner_id ?? record.user_id ?? record.created_by_id;
  if (ownerId !== undefined && ownerId !== null) return String(ownerId) === String(user.id);
  const ownerEmail = text(record.owner_email ?? record.author_email).toLowerCase();
  if (ownerEmail) return ownerEmail === user.email.toLowerCase();
  return text(record.author).toLowerCase() === user.name.toLowerCase();
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof ApiError || error instanceof Error ? error.message : fallback;
}

function CommunicationFlow({ steps }: { steps: Array<{ title: string; description: string; icon: typeof BookOpen }> }) {
  return <section className="domain-communication" aria-label="How this feature communicates with KUI services">
    <div className="domain-communication-heading">
      <span>CONNECTED TO THE KUI PLATFORM</span>
      <p>Each action goes through the API. The server checks access and owns the final record state.</p>
    </div>
    <div className="domain-flow">
      {steps.map(({ title, description, icon: Icon }, index) => <div className="domain-flow-step" key={title}>
        <span className="domain-flow-icon"><Icon size={17} /></span>
        <span className="domain-flow-number">0{index + 1}</span>
        <b>{title}</b>
        <small>{description}</small>
        {index < steps.length - 1 && <ChevronRight className="domain-flow-arrow" size={16} aria-hidden="true" />}
      </div>)}
    </div>
  </section>;
}

function SearchAndPagination({
  value, onSearch, page, hasNext, onPageChange, count,
}: {
  value: string;
  onSearch: (value: string) => void;
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  count?: number;
}) {
  return <div className="domain-list-controls">
    <label className="domain-search"><Search size={16} /><input value={value} onChange={(event) => onSearch(event.target.value)} placeholder="Search published content…" /></label>
    <span className="domain-result-count">{count === undefined ? 'Search results' : `${count} results`}</span>
    <div className="domain-pagination">
      <button className="workspace-secondary-button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ChevronLeft size={14} />Previous</button>
      <span>Page {page}</span>
      <button className="workspace-secondary-button" disabled={!hasNext} onClick={() => onPageChange(page + 1)}>Next<ChevronRight size={14} /></button>
    </div>
  </div>;
}

function CreateToggle({ open, onClick, label }: { open: boolean; onClick: () => void; label: string }) {
  return <button className="workspace-primary-button" type="button" onClick={onClick}>
    {open ? <X size={15} /> : <Plus size={15} />}{open ? 'Close form' : label}
  </button>;
}

export function ResourceLibraryView({ query, user }: { query: string; user: KuiUser }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Lecture notes');
  const [course, setCourse] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const searchTerm = [query, search].filter(Boolean).join(' ').trim();
  const list = useDomainPage<ResourceRecord>(domainAApi.resources.list, searchTerm, page);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setNotice('');
    setError('');
    const safeExternalUrl = externalUrl ? safeHttpUrl(externalUrl) : '';
    if (externalUrl && !safeExternalUrl) return setError('Enter a valid http or https link.');
    if (!file && !safeExternalUrl) return setError('Choose a file or add a video/practical link.');
    if (file) {
      const fileError = validateFile(file, resourceExtensions);
      if (fileError) return setError(fileError);
    }

    setSubmitting(true);
    try {
      if (file) {
        const data = new FormData();
        data.append('title', title.trim());
        data.append('description', description.trim());
        data.append('category', category);
        data.append('course', course.trim());
        if (safeExternalUrl) data.append('external_url', safeExternalUrl);
        data.append('file', file);
        await domainAApi.resources.upload(data);
      } else {
        await domainAApi.resources.create({
          title: title.trim(), description: description.trim(), category, course: course.trim(), external_url: safeExternalUrl,
        });
      }
      setTitle('');
      setDescription('');
      setCourse('');
      setExternalUrl('');
      setFile(null);
      setShowForm(false);
      setNotice('Resource submitted. The KUI API will validate the file and apply your publishing permissions.');
      list.reload();
    } catch (caught) {
      setError(messageOf(caught, 'Unable to submit this resource.'));
    } finally {
      setSubmitting(false);
    }
  };

  const download = async (resource: ResourceRecord) => {
    setNotice('');
    setError('');
    try {
      const { download_url } = await domainAApi.resources.download(resource.id);
      const url = safeHttpUrl(download_url);
      if (!url) throw new Error('The API did not return a valid secure download link.');
      window.location.assign(url);
    } catch (caught) {
      setError(messageOf(caught, 'Unable to download this resource.'));
    }
  };

  return <section className="workspace-module domain-a-view">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">A · LEARNING &amp; PROJECT WORK</span><h2>Academic resource library</h2><p>Lecture notes, past papers, journals, tutorials, practicals and video links.</p></div>
      <CreateToggle open={showForm} onClick={() => setShowForm((value) => !value)} label="Share a resource" />
    </div>
    <CommunicationFlow steps={[
      { title: 'Choose a file or link', description: 'PDFs, slides, documents, images, MP4 or a learning link.', icon: CloudUpload },
      { title: 'KUI API validates', description: 'The server checks your access, file type and upload size.', icon: ShieldAlert },
      { title: 'Storage + metadata', description: 'Bytes go to private object storage; records keep metadata and a storage key.', icon: HardDrive },
      { title: 'Search and download', description: 'Search published items; downloads use a server-issued secure URL.', icon: Database },
    ]} />
    <p className="domain-notice"><ShieldAlert size={15} />The server remains authoritative for file validation, publication/review status and access checks.</p>
    {(notice || error) && <p className={error ? 'workspace-api-error' : 'workspace-notice'} role={error ? 'alert' : 'status'}>{error || notice}{notice && <Link to="/app/notifications"> View notifications</Link>}</p>}
    {showForm && <form className="workspace-create-form domain-form" onSubmit={(event) => void submit(event)}>
      <div className="domain-form-title"><h3>Share learning material</h3><span>Files above 25 MB are rejected before upload.</span></div>
      <div className="domain-form-grid">
        <label>Resource title<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></label>
        <label>Resource type<select value={category} onChange={(event) => setCategory(event.target.value)}><option>Lecture notes</option><option>Past papers</option><option>Journals</option><option>Tutorials</option><option>Practicals</option><option>Video tutorial</option></select></label>
        <label>Course / subject<input value={course} onChange={(event) => setCourse(event.target.value)} placeholder="e.g. Data Structures" /></label>
        <label>Video or practical link (optional)<input type="url" value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} placeholder="https://…" /></label>
      </div>
      <label>Description<textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={2000} /></label>
      <label>Upload file (optional)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.png,.jpg,.jpeg,.webp" onChange={(event) => setFile(event.target.files?.[0] || null)} /><small>Accepted: PDF, Word, PowerPoint, MP4 and common image formats · 25 MB max.</small></label>
      {file && <p className="domain-selected-file"><FileText size={15} />{file.name} · {fileSize(file.size)}</p>}
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button" disabled={submitting}>{submitting ? 'Sending to KUI API…' : 'Submit resource'}</button></div>
    </form>}
    <SearchAndPagination value={search} onSearch={(value) => { setSearch(value); setPage(1); }} page={page} hasNext={list.hasNext} onPageChange={setPage} count={list.count} />
    {list.loading && <div className="workspace-empty">Loading resources from the KUI API…</div>}
    {list.error && <div className="workspace-api-error" role="alert">{list.error}</div>}
    {!list.loading && !list.error && list.items.length === 0 && <div className="workspace-empty"><BookOpen size={24} /><h3>No resources found</h3><p>Published or approved resources will appear here.</p></div>}
    {!list.loading && !list.error && list.items.length > 0 && <div className="workspace-card-grid">{list.items.map((resource) => <ResourceCard key={resource.id} resource={resource} onDownload={() => void download(resource)} onError={setError} onNotice={setNotice} />)}</div>}
    <div className="domain-role-note"><b>Signed in as {user.name}</b><span>Upload review and publish permissions are determined by your account role on the server.</span></div>
  </section>;
}

function ResourceCard({
  resource, onDownload, onError, onNotice,
}: {
  resource: ResourceRecord;
  onDownload: () => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('Copyright or ownership concern');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const report = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    onError('');
    try {
      await domainAApi.resources.report(resource.id, reason, details.trim());
      setReportOpen(false);
      setDetails('');
      onNotice('Report sent to the moderation queue.');
    } catch (caught) {
      onError(messageOf(caught, 'Unable to report this resource.'));
    } finally {
      setBusy(false);
    }
  };

  const externalUrl = safeHttpUrl(resource.external_url);
  return <article className="workspace-record-card domain-record-card">
    <div className="record-topline"><span className="record-type">{text(resource.category, 'RESOURCE')}</span><span className={`domain-status ${text(resource.status, 'Published').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>{text(resource.status, 'Published')}</span></div>
    <h3>{text(resource.title || resource.name, 'Untitled resource')}</h3>
    <p>{text(resource.description, 'Shared learning material.')}</p>
    <div className="domain-meta">
      {resource.course && <span>{resource.course}</span>}
      {resource.file_name && <span><FileText size={13} />{resource.file_name}</span>}
      {resource.file_size && <span>{fileSize(resource.file_size)}</span>}
      {resource.author && <span>Shared by {resource.author}</span>}
    </div>
    <div className="record-actions domain-record-actions">
      <button className="workspace-primary-button" onClick={onDownload}><ArrowDownToLine size={14} />Download securely</button>
      {externalUrl && <a href={externalUrl} target="_blank" rel="noreferrer">Open learning link<ExternalLink size={13} /></a>}
      <button className="domain-report-button" type="button" onClick={() => setReportOpen((value) => !value)}><ShieldAlert size={13} />Report</button>
    </div>
    {reportOpen && <form className="domain-inline-form" onSubmit={(event) => void report(event)}>
      <label>Reason<select value={reason} onChange={(event) => setReason(event.target.value)}><option>Copyright or ownership concern</option><option>Incorrect or outdated material</option><option>Unsafe or inappropriate content</option><option>Other</option></select></label>
      <label>Details<textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={2} required maxLength={1000} /></label>
      <div><button type="button" className="workspace-secondary-button" onClick={() => setReportOpen(false)}>Cancel</button><button className="workspace-primary-button" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button></div>
    </form>}
  </article>;
}

type ProjectFormData = { title: string; description: string; technologies: string; codeUrl: string; demoUrl: string };
const emptyProjectForm: ProjectFormData = { title: '', description: '', technologies: '', codeUrl: '', demoUrl: '' };

export function ProjectShowcaseView({ query, user }: { query: string; user: KuiUser }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProjectFormData>(emptyProjectForm);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const searchTerm = [query, search].filter(Boolean).join(' ').trim();
  const list = useDomainPage<ProjectRecord>(domainAApi.projects.list, searchTerm, page);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const codeUrl = form.codeUrl ? safeHttpUrl(form.codeUrl) : '';
    const demoUrl = form.demoUrl ? safeHttpUrl(form.demoUrl) : '';
    if (form.codeUrl && !codeUrl) return setError('Enter a valid http or https code repository link.');
    if (form.demoUrl && !demoUrl) return setError('Enter a valid http or https demo link.');
    if (screenshot) {
      const fileError = validateFile(screenshot, imageExtensions);
      if (fileError) return setError(fileError);
    }

    setSubmitting(true);
    try {
      await domainAApi.projects.create({
        title: form.title.trim(),
        description: form.description.trim(),
        technologies: strings(form.technologies),
        code_url: codeUrl,
        demo_url: demoUrl,
      }, screenshot || undefined);
      setForm(emptyProjectForm);
      setScreenshot(null);
      setShowForm(false);
      setNotice('Project submitted. The API saved the project details and linked screenshot metadata to file storage.');
      list.reload();
    } catch (caught) {
      setError(messageOf(caught, 'Unable to submit this project.'));
    } finally {
      setSubmitting(false);
    }
  };

  const rate = async (projectId: string | number, value: number) => {
    setError('');
    setNotice('');
    try {
      await domainAApi.projects.rate(projectId, value);
      setNotice('Your rating was saved. The server keeps one active rating per member and project.');
      list.reload();
    } catch (caught) {
      setError(messageOf(caught, 'Unable to save this rating.'));
    }
  };

  const updateProject = async (projectId: string | number, data: ProjectFormData) => {
    const codeUrl = data.codeUrl ? safeHttpUrl(data.codeUrl) : '';
    const demoUrl = data.demoUrl ? safeHttpUrl(data.demoUrl) : '';
    if (data.codeUrl && !codeUrl) throw new Error('Enter a valid http or https code repository link.');
    if (data.demoUrl && !demoUrl) throw new Error('Enter a valid http or https demo link.');
    await domainAApi.projects.update(projectId, {
      title: data.title.trim(),
      description: data.description.trim(),
      technologies: strings(data.technologies),
      code_url: codeUrl,
      demo_url: demoUrl,
    });
    setNotice('Project details updated.');
    list.reload();
  };

  return <section className="workspace-module domain-a-view">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">A · LEARNING &amp; PROJECT WORK</span><h2>Project showcase</h2><p>Published student projects, their technologies, screenshots, code and live demos.</p></div>
      <CreateToggle open={showForm} onClick={() => setShowForm((value) => !value)} label="Publish a project" />
    </div>
    <CommunicationFlow steps={[
      { title: 'Publish project', description: 'Add a description, technologies and optional screenshot.', icon: Code2 },
      { title: 'Store media', description: 'The project API stores screenshot bytes and returns metadata.', icon: HardDrive },
      { title: 'Owner updates', description: 'Owners can edit their listing and code/demo links.', icon: Users },
      { title: 'Peer feedback', description: 'Comments and one active rating per member are API-backed.', icon: Star },
    ]} />
    {(notice || error) && <p className={error ? 'workspace-api-error' : 'workspace-notice'} role={error ? 'alert' : 'status'}>{error || notice}{notice && <Link to="/app/notifications"> View notifications</Link>}</p>}
    {showForm && <form className="workspace-create-form domain-form" onSubmit={(event) => void submit(event)}>
      <div className="domain-form-title"><h3>Project details</h3><span>Screenshot maximum: 25 MB · server checks access and publication state.</span></div>
      <div className="domain-form-grid">
        <label>Project title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required maxLength={160} /></label>
        <label>Technologies (comma separated)<input value={form.technologies} onChange={(event) => setForm((value) => ({ ...value, technologies: event.target.value }))} placeholder="React, Python, PostgreSQL" /></label>
        <label>Code repository link<input type="url" value={form.codeUrl} onChange={(event) => setForm((value) => ({ ...value, codeUrl: event.target.value }))} placeholder="https://github.com/…" /></label>
        <label>Live demo link<input type="url" value={form.demoUrl} onChange={(event) => setForm((value) => ({ ...value, demoUrl: event.target.value }))} placeholder="https://…" /></label>
      </div>
      <label>Project description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required maxLength={3000} /></label>
      <label>Screenshot / preview image<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(event) => setScreenshot(event.target.files?.[0] || null)} /><small>PNG, JPG or WebP · 25 MB max.</small></label>
      {screenshot && <p className="domain-selected-file"><FileText size={15} />{screenshot.name} · {fileSize(screenshot.size)}</p>}
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button" disabled={submitting}>{submitting ? 'Sending to KUI API…' : 'Submit project'}</button></div>
    </form>}
    <SearchAndPagination value={search} onSearch={(value) => { setSearch(value); setPage(1); }} page={page} hasNext={list.hasNext} onPageChange={setPage} count={list.count} />
    {list.loading && <div className="workspace-empty">Loading projects from the KUI API…</div>}
    {list.error && <div className="workspace-api-error" role="alert">{list.error}</div>}
    {!list.loading && !list.error && list.items.length === 0 && <div className="workspace-empty"><Code2 size={24} /><h3>No projects found</h3><p>Published projects will appear here for the community to explore.</p></div>}
    {!list.loading && !list.error && list.items.length > 0 && <div className="workspace-card-grid">{list.items.map((project) => <ProjectCard key={project.id} project={project} user={user} onRate={(value) => void rate(project.id, value)} onEdit={(data) => updateProject(project.id, data)} onError={setError} onNotice={setNotice} />)}</div>}
  </section>;
}

function ProjectCard({
  project, user, onRate, onEdit, onError, onNotice,
}: {
  project: ProjectRecord;
  user: KuiUser;
  onRate: (value: number) => void;
  onEdit: (data: ProjectFormData) => Promise<void>;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const [ratingBusy, setRatingBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ProjectFormData>({
    title: text(project.title || project.name),
    description: text(project.description),
    technologies: strings(project.technologies || project.tags).join(', '),
    codeUrl: text(project.code_url),
    demoUrl: text(project.demo_url),
  });
  const screenshot = safeHttpUrl(project.screenshot_url || project.image_url || project.preview_url);
  const codeUrl = safeHttpUrl(project.code_url);
  const demoUrl = safeHttpUrl(project.demo_url);
  const technologies = strings(project.technologies || project.tags);
  const currentRating = Number(project.user_rating || project.current_user_rating || 0);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    onError('');
    try {
      await onEdit(form);
      setEditing(false);
    } catch (caught) {
      onError(messageOf(caught, 'Unable to update this project.'));
    } finally {
      setSaving(false);
    }
  };
  const submitRating = async (value: number) => {
    setRatingBusy(true);
    try { await onRate(value); } finally { setRatingBusy(false); }
  };

  return <article className="workspace-record-card domain-record-card">
    {screenshot && <img className="project-preview-image" src={screenshot} alt={`${text(project.title || project.name, 'Project')} screenshot`} loading="lazy" />}
    <div className="record-topline"><span className="record-type">{text(project.category, 'STUDENT PROJECT')}</span><span className="domain-status">{text(project.status, 'Published')}</span></div>
    <h3>{text(project.title || project.name, 'Untitled project')}</h3>
    <p>{text(project.description, 'Project details shared by the KUI community.')}</p>
    {technologies.length > 0 && <div className="record-tags">{technologies.map((technology) => <span key={technology}>{technology}</span>)}</div>}
    <div className="project-links">
      {codeUrl && <a href={codeUrl} target="_blank" rel="noreferrer"><Code2 size={14} />Code</a>}
      {demoUrl && <a href={demoUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} />Live demo</a>}
      {project.author && <span>By {project.author}</span>}
    </div>
    <div className="project-rating" aria-label={`Current average rating ${Number(project.average_rating || 0).toFixed(1)} out of 5`}>
      <span><Star size={14} fill="currentColor" />{Number(project.average_rating || 0).toFixed(1)} <small>({Number(project.rating_count || 0)} ratings)</small></span>
      <div aria-label="Rate project from one to five stars">{[1, 2, 3, 4, 5].map((value) => <button key={value} className={value <= currentRating ? 'selected' : ''} disabled={ratingBusy} aria-label={`Rate ${value} out of 5`} onClick={() => void submitRating(value)}><Star size={15} fill={value <= currentRating ? 'currentColor' : 'none'} /></button>)}</div>
    </div>
    {currentRating > 0 && <small className="domain-current-rating">Your active rating: {currentRating}/5. Rating again updates your existing rating.</small>}
    <div className="record-actions domain-record-actions">
      <ProjectComments projectId={project.id} onError={onError} onNotice={onNotice} />
      {ownedBy(project, user) && <button className="domain-report-button" onClick={() => setEditing((value) => !value)}><Code2 size={13} />{editing ? 'Cancel edit' : 'Edit project'}</button>}
    </div>
    {editing && ownedBy(project, user) && <form className="domain-inline-form" onSubmit={(event) => void save(event)}>
      <label>Title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label>
      <label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label>
      <label>Technologies<input value={form.technologies} onChange={(event) => setForm((value) => ({ ...value, technologies: event.target.value }))} /></label>
      <label>Code repository<input type="url" value={form.codeUrl} onChange={(event) => setForm((value) => ({ ...value, codeUrl: event.target.value }))} /></label>
      <label>Live demo<input type="url" value={form.demoUrl} onChange={(event) => setForm((value) => ({ ...value, demoUrl: event.target.value }))} /></label>
      <div><button className="workspace-primary-button" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></div>
    </form>}
  </article>;
}

function ProjectComments({ projectId, onError, onNotice }: {
  projectId: string | number;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const load = async () => {
    setLoading(true);
    onError('');
    try {
      const response = await domainAApi.projects.comments(projectId);
      setComments(Array.isArray(response) ? response : response.results);
    } catch (caught) {
      onError(messageOf(caught, 'Unable to load project comments.'));
    } finally {
      setLoading(false);
    }
  };
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void load();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    onError('');
    try {
      await domainAApi.projects.addComment(projectId, body.trim());
      setBody('');
      await load();
      onNotice('Comment posted to the project discussion.');
    } catch (caught) {
      onError(messageOf(caught, 'Unable to post your comment.'));
    } finally {
      setSubmitting(false);
    }
  };
  return <div className="project-comments">
    <button className="domain-report-button" onClick={toggle}><MessageSquare size={13} />{open ? 'Hide comments' : 'Comments'}</button>
    {open && <div className="domain-inline-form">
      {loading ? <small>Loading comments…</small> : comments.length ? comments.map((comment) => <p className="project-comment" key={comment.id}><b>{text(comment.author_name || comment.author, 'KUI member')}</b>{text(comment.body || comment.description)}</p>) : <small>No comments yet. Start the discussion.</small>}
      <form onSubmit={(event) => void submit(event)}><label>Add a comment<textarea rows={2} value={body} onChange={(event) => setBody(event.target.value)} required maxLength={1500} /></label><button className="workspace-primary-button" disabled={submitting}>{submitting ? 'Posting…' : 'Post comment'}<Send size={13} /></button></form>
    </div>}
  </div>;
}

type IdeaFormData = { title: string; problem: string; solution: string; skills: string; invites: string };

export function ProjectIdeasView({ query, user }: { query: string; user: KuiUser }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<IdeaFormData>({ title: '', problem: '', solution: '', skills: '', invites: '' });
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const searchTerm = [query, search].filter(Boolean).join(' ').trim();
  const list = useDomainPage<ProjectIdea>(domainAApi.ideas.list, searchTerm, page);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      await domainAApi.ideas.create({
        title: form.title.trim(),
        problem: form.problem.trim(),
        solution: form.solution.trim(),
        required_skills: strings(form.skills),
        invited_emails: strings(form.invites),
      });
      setForm({ title: '', problem: '', solution: '', skills: '', invites: '' });
      setShowForm(false);
      setNotice('Idea shared. The KUI API records invitations and sends updates to invited collaborators.');
      list.reload();
    } catch (caught) {
      setError(messageOf(caught, 'Unable to submit this idea.'));
    } finally {
      setSubmitting(false);
    }
  };

  const request = async (ideaId: string | number, message: string) => {
    await domainAApi.ideas.requestCollaboration(ideaId, message);
    setNotice('Collaboration request sent to the owner. The API notifies you when a decision is made.');
    list.reload();
  };

  return <section className="workspace-module domain-a-view">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">A · LEARNING &amp; PROJECT WORK</span><h2>Project ideas &amp; collaboration</h2><p>Describe a problem, propose a solution and find people with the skills to build it.</p></div>
      <CreateToggle open={showForm} onClick={() => setShowForm((value) => !value)} label="Share an idea" />
    </div>
    <CommunicationFlow steps={[
      { title: 'Share the opportunity', description: 'Problem, proposed solution, skills and optional invitations.', icon: Lightbulb },
      { title: 'Request collaboration', description: 'The requester and project owner are linked in the API.', icon: Send },
      { title: 'Owner decides', description: 'The idea owner approves or declines each request.', icon: Check },
      { title: 'Notify participants', description: 'The server sends the decision to inbox notifications.', icon: Bell },
    ]} />
    {(notice || error) && <p className={error ? 'workspace-api-error' : 'workspace-notice'} role={error ? 'alert' : 'status'}>{error || notice}{notice && <Link to="/app/notifications"> Open notifications</Link>}</p>}
    {showForm && <form className="workspace-create-form domain-form" onSubmit={(event) => void submit(event)}>
      <div className="domain-form-title"><h3>Propose a project idea</h3><span>Invitations are routed through the KUI API.</span></div>
      <label>Idea title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required maxLength={160} /></label>
      <label>Problem to solve<textarea rows={3} value={form.problem} onChange={(event) => setForm((value) => ({ ...value, problem: event.target.value }))} required maxLength={2000} /></label>
      <label>Proposed solution<textarea rows={3} value={form.solution} onChange={(event) => setForm((value) => ({ ...value, solution: event.target.value }))} required maxLength={2000} /></label>
      <div className="domain-form-grid">
        <label>Skills / technologies needed<input value={form.skills} onChange={(event) => setForm((value) => ({ ...value, skills: event.target.value }))} placeholder="React, UI design, Python" /></label>
        <label>Invite university emails (optional)<input value={form.invites} onChange={(event) => setForm((value) => ({ ...value, invites: event.target.value }))} placeholder="name@students.kibu.ac.ke, …" /></label>
      </div>
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button" disabled={submitting}>{submitting ? 'Sending to KUI API…' : 'Share idea'}</button></div>
    </form>}
    <SearchAndPagination value={search} onSearch={(value) => { setSearch(value); setPage(1); }} page={page} hasNext={list.hasNext} onPageChange={setPage} count={list.count} />
    {list.loading && <div className="workspace-empty">Loading project ideas from the KUI API…</div>}
    {list.error && <div className="workspace-api-error" role="alert">{list.error}</div>}
    {!list.loading && !list.error && list.items.length === 0 && <div className="workspace-empty"><Lightbulb size={24} /><h3>No project ideas found</h3><p>Share an idea or search for a project that needs your skills.</p></div>}
    {!list.loading && !list.error && list.items.length > 0 && <div className="workspace-card-grid">{list.items.map((idea) => <IdeaCard key={idea.id} idea={idea} user={user} onRequest={request} onError={setError} onNotice={setNotice} />)}</div>}
  </section>;
}

function IdeaCard({
  idea, user, onRequest, onError, onNotice,
}: {
  idea: ProjectIdea;
  user: KuiUser;
  onRequest: (ideaId: string | number, message: string) => Promise<void>;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const skills = strings(idea.required_skills || idea.skills || idea.technologies);
  const isOwner = ownedBy(idea, user);
  const requestCollaboration = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    onError('');
    try {
      await onRequest(idea.id, requestMessage.trim());
      setRequestMessage('');
      setRequestOpen(false);
    } catch (caught) {
      onError(messageOf(caught, 'Unable to send the collaboration request.'));
    } finally {
      setSending(false);
    }
  };
  const decide = async (requestId: string | number, decision: 'approve' | 'reject') => {
    setSavingDecision(true);
    onError('');
    try {
      await domainAApi.ideas.decideRequest(idea.id, requestId, decision);
      onNotice(`Collaboration ${decision === 'approve' ? 'approved' : 'declined'}. The API has notified the requester.`);
      setShowRequests(false);
    } catch (caught) {
      onError(messageOf(caught, 'Unable to record the owner decision.'));
    } finally {
      setSavingDecision(false);
    }
  };

  return <article className="workspace-record-card domain-record-card">
    <div className="record-topline"><span className="record-type">PROJECT IDEA</span><span className="domain-status">{text(idea.status, 'Open for collaboration')}</span></div>
    <h3>{text(idea.title || idea.name, 'Untitled idea')}</h3>
    <p><b>Problem:</b> {text(idea.problem || idea.description, 'Problem statement not provided.')}</p>
    <p><b>Proposed solution:</b> {text(idea.solution, 'Solution details not provided.')}</p>
    {skills.length > 0 && <div className="record-tags">{skills.map((skill) => <span key={skill}>{skill}</span>)}</div>}
    {idea.author && <small className="idea-owner">Proposed by {idea.author}</small>}
    <div className="record-actions domain-record-actions">
      {!isOwner && <button className="workspace-primary-button" onClick={() => setRequestOpen((value) => !value)}><Users size={14} />{requestOpen ? 'Cancel request' : 'Request to collaborate'}</button>}
      {isOwner && <button className="workspace-secondary-button" onClick={() => setShowRequests((value) => !value)}><Users size={14} />{showRequests ? 'Hide requests' : 'Review requests'}</button>}
    </div>
    {requestOpen && <form className="domain-inline-form" onSubmit={(event) => void requestCollaboration(event)}>
      <label>Message to the idea owner<textarea rows={3} value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} required maxLength={1000} placeholder="Tell the owner how you can help…" /></label>
      <button className="workspace-primary-button" disabled={sending}>{sending ? 'Sending…' : 'Send collaboration request'}<Send size={13} /></button>
    </form>}
    {showRequests && isOwner && <IdeaRequestsPanel ideaId={idea.id} saving={savingDecision} onDecision={(requestId, decision) => void decide(requestId, decision)} onError={onError} />}
  </article>;
}

function IdeaRequestsPanel({
  ideaId, saving, onDecision, onError,
}: {
  ideaId: string | number;
  saving: boolean;
  onDecision: (requestId: string | number, decision: 'approve' | 'reject') => void;
  onError: (message: string) => void;
}) {
  const [requests, setRequests] = useState<CollaborationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    domainAApi.ideas.requests(ideaId)
      .then((response) => {
        if (active) setRequests(Array.isArray(response) ? response : response.results);
      })
      .catch((caught: unknown) => {
        if (active) onError(messageOf(caught, 'Unable to load collaboration requests.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [ideaId, onError]);
  if (loading) return <div className="domain-inline-form"><small>Loading collaboration requests…</small></div>;
  return <div className="domain-inline-form">
    {!requests.length && <small>No pending collaboration requests.</small>}
    {requests.map((request) => <div className="idea-request" key={request.id}>
      <div><b>{text(request.requester_name || request.author, 'KUI member')}</b><p>{text(request.message, 'Collaboration request')}</p><small>{text(request.status, 'Pending')}</small></div>
      {text(request.status, 'pending').toLowerCase() === 'pending' && <div><button className="workspace-primary-button" disabled={saving} onClick={() => onDecision(request.id, 'approve')}><Check size={13} />Approve</button><button className="workspace-secondary-button" disabled={saving} onClick={() => onDecision(request.id, 'reject')}><X size={13} />Decline</button></div>}
    </div>)}
  </div>;
}
