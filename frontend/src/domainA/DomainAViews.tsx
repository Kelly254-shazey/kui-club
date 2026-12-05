import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownToLine, ArrowUpRight, Bell, BookOpen, Check, ChevronLeft, ChevronRight,
  CloudUpload, Code2, Database, ExternalLink, FileText, HardDrive, Lightbulb, MessageSquare,
  Plus, Search, Send, ShieldAlert, Star, Users, X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { domainAApi, type ApiRecord, type CollectionResponse, type ResourceRecord } from '../api/endpoints';
import { ApiError } from '../api/client';
import type { KuiUser } from '../api/endpoints';
import { useDomainPage } from './useDomainPage';
import { claimStarterIdea, createProjectIdea, decideProjectRequest, requestProjectCollaboration, useProjectIdeas, useProjectNotices, type LocalProjectIdea } from './projectIdeasStore';
import { addShowcaseComment, claimStarterProject, createShowcaseProject, rateShowcaseProject, updateShowcaseProject, useShowcaseProjects, type LocalShowcaseProject } from './projectShowcaseStore';

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const resourceExtensions = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'mp4']);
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
  if (file.size > MAX_UPLOAD_BYTES) return 'Files must be 20 MB or smaller.';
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
  const [category, setCategory] = useState('');
  const [resourceType, setResourceType] = useState('lecture_note');
  const [categoryOptions, setCategoryOptions] = useState<Array<{ category_id: number; category_name: string }>>([]);
  const [sharingPolicy, setSharingPolicy] = useState('author_owned');
  const [externalUrl, setExternalUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const searchTerm = [query, search].filter(Boolean).join(' ').trim();
  const list = useDomainPage<ResourceRecord>(domainAApi.resources.list, searchTerm, page);

  useEffect(() => {
    void domainAApi.resources.categories().then((response) => {
      setCategoryOptions(response.data);
      if (response.data[0]) setCategory(response.data[0].category_name);
    }).catch((caught) => setError(messageOf(caught, 'Unable to load resource categories.')));
  }, []);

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
        const categoryId = categoryOptions.find((item) => item.category_name === category)?.category_id;
        if (!categoryId) throw new Error('Select a category supplied by the KUI API.');
        data.append('category_id', String(categoryId));
        data.append('resource_type', resourceType);
        data.append('sharing_policy', sharingPolicy);
        if (safeExternalUrl) data.append('external_url', safeExternalUrl);
        data.append('file', file);
        await domainAApi.resources.upload(data);
      } else {
        const categoryId = categoryOptions.find((item) => item.category_name === category)?.category_id;
        if (!categoryId) throw new Error('Select a category supplied by the KUI API.');
        await domainAApi.resources.create({ title: title.trim(), description: description.trim(), category_id: categoryId, resource_type: resourceType, sharing_policy: sharingPolicy, external_url: safeExternalUrl });
      }
      setTitle('');
      setDescription('');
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
      const downloadUrl = await domainAApi.resources.download(resource.content_id as number | string || resource.id);
      const url = downloadUrl.startsWith('blob:') ? downloadUrl : safeHttpUrl(downloadUrl);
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
      <div className="domain-form-title"><h3>Share learning material</h3><span>Files above 20 MB are rejected before upload.</span></div>
      <div className="domain-form-grid">
        <label>Resource title<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={160} /></label>
        <label>Resource category<select value={category} onChange={(event) => setCategory(event.target.value)} required><option value="">Select category</option>{categoryOptions.map((option) => <option key={option.category_id}>{option.category_name}</option>)}</select></label>
        <label>Resource type<select value={resourceType} onChange={(event) => setResourceType(event.target.value)}>{['lecture_note','past_paper','journal','tutorial','practical','video_tutorial','reference','other'].map((type) => <option key={type}>{type}</option>)}</select></label>
        <label>Sharing policy<select value={sharingPolicy} onChange={(event) => setSharingPolicy(event.target.value)}><option value="author_owned">Author owned</option><option value="club_approved">Club approved</option><option value="licensed">Licensed</option><option value="restricted">Restricted</option></select></label>
        <label>Video or practical link (optional)<input type="url" value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} placeholder="https://…" /></label>
      </div>
      <label>Description<textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={2000} /></label>
      <label>Upload file (optional)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.mp4" onChange={(event) => setFile(event.target.files?.[0] || null)} /><small>Accepted: PDF, Word, PowerPoint, Excel and MP4 · 20 MB max.</small></label>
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
  const [reason, setReason] = useState('copyright');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const report = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    onError('');
    try {
      await domainAApi.resources.report(resource.content_id as number | string || resource.id, reason, details.trim());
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
      <label>Reason<select value={reason} onChange={(event) => setReason(event.target.value)}><option value="copyright">Copyright or ownership concern</option><option value="incorrect_material">Incorrect or outdated material</option><option value="unsafe_file">Unsafe or inappropriate content</option><option value="other">Other</option></select></label>
      <label>Details<textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={2} required maxLength={1000} /></label>
      <div><button type="button" className="workspace-secondary-button" onClick={() => setReportOpen(false)}>Cancel</button><button className="workspace-primary-button" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button></div>
    </form>}
  </article>;
}

type ProjectFormData = { title: string; description: string; technologies: string; codeUrl: string; demoUrl: string; screenshotUrl?: string };
const emptyProjectForm: ProjectFormData = { title: '', description: '', technologies: '', codeUrl: '', demoUrl: '' };

export function ProjectShowcaseView({ query, user }: { query: string; user: KuiUser }) {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ProjectFormData>(emptyProjectForm);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const projects = useShowcaseProjects();
  const searchTerms = [query, search].join(' ').toLowerCase().split(/\s+/).filter(Boolean);
  const filteredProjects = projects.filter((project) => {
    const searchableText = `${project.title} ${project.description} ${project.technologies.join(' ')} ${project.ownerName}`.toLowerCase();
    return searchTerms.every((term) => searchableText.includes(term));
  });

  useEffect(() => {
    claimStarterProject(String(user.id), user.name);
  }, [user.id, user.name]);

  const projectDraft = (data: ProjectFormData, screenshotUrl = '') => {
    const codeUrl = data.codeUrl ? safeHttpUrl(data.codeUrl) : '';
    const demoUrl = data.demoUrl ? safeHttpUrl(data.demoUrl) : '';
    if (data.codeUrl && !codeUrl) throw new Error('Enter a valid http or https code repository link.');
    if (data.demoUrl && !demoUrl) throw new Error('Enter a valid http or https demo link.');
    if (!data.title.trim() || !data.description.trim()) throw new Error('Enter a project title and description.');
    return {
      title: data.title.trim(),
      description: data.description.trim(),
      technologies: strings(data.technologies),
      codeUrl,
      demoUrl,
      screenshotUrl,
    };
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      if (screenshot) {
        const fileError = validateFile(screenshot, imageExtensions);
        if (fileError) throw new Error(fileError);
      }
      const screenshotUrl = screenshot ? URL.createObjectURL(screenshot) : '';
      createShowcaseProject(projectDraft(form, screenshotUrl), { id: String(user.id), name: user.name });
      setForm(emptyProjectForm);
      setScreenshot(null);
      setShowForm(false);
      setNotice('Project published in this frontend preview.');
    } catch (caught) {
      setError(messageOf(caught, 'Unable to submit this project.'));
    }
  };

  const rate = (projectId: string, value: number) => {
    setError('');
    setNotice('');
    rateShowcaseProject(projectId, String(user.id), value);
    setNotice('Your rating is saved in this preview. Rating again updates your active rating.');
  };

  const updateProject = (projectId: string, data: ProjectFormData) => {
    setError('');
    setNotice('');
    try {
      const currentProject = projects.find((project) => project.id === projectId);
      if (!currentProject || !      updateShowcaseProject(projectId, String(user.id), projectDraft(data, data.screenshotUrl ?? currentProject.screenshotUrl))) {
        throw new Error('You can only edit a project you own.');
      }
      setNotice('Project updated in this frontend preview.');
      return true;
    } catch (caught) {
      setError(messageOf(caught, 'Unable to update this project.'));
      return false;
    }
  };

  return <section className="workspace-module domain-a-view">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">PROJECTS</span><h2>Project showcase</h2><p>Publish a project with its technologies, preview, code and demo links.</p></div>
      <CreateToggle open={showForm} onClick={() => setShowForm((value) => !value)} label="Publish a project" />
    </div>
    {(notice || error) && <p className={error ? 'workspace-api-error' : 'workspace-notice'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
    {showForm && <form className="workspace-create-form domain-form" onSubmit={submit}>
      <div className="domain-form-title"><h3>Project details</h3><span>Preview only · changes reset when the page reloads.</span></div>
      <div className="domain-form-grid">
        <label>Project title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required maxLength={160} /></label>
        <label>Technologies (comma separated)<input value={form.technologies} onChange={(event) => setForm((value) => ({ ...value, technologies: event.target.value }))} placeholder="React, Python, PostgreSQL" /></label>
        <label>Code repository link<input type="url" value={form.codeUrl} onChange={(event) => setForm((value) => ({ ...value, codeUrl: event.target.value }))} placeholder="https://github.com/…" /></label>
        <label>Live demo link<input type="url" value={form.demoUrl} onChange={(event) => setForm((value) => ({ ...value, demoUrl: event.target.value }))} placeholder="https://…" /></label>
      </div>
      <label>Project description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required maxLength={3000} /></label>
      <label>Screenshot / preview image<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(event) => setScreenshot(event.target.files?.[0] || null)} /><small>PNG, JPG or WebP · 25 MB max.</small></label>
      {screenshot && <p className="domain-selected-file"><FileText size={15} />{screenshot.name} · {fileSize(screenshot.size)}</p>}
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button">Publish project</button></div>
    </form>}
    <div className="domain-list-controls"><label className="domain-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects, technologies or owners…" /></label><span className="domain-result-count">{filteredProjects.length} projects</span></div>
    {!filteredProjects.length && <div className="workspace-empty"><Code2 size={24} /><h3>No projects found</h3><p>Try another search or publish a project.</p></div>}
    <div className="workspace-card-grid">{filteredProjects.map((project) => <ProjectCard key={project.id} project={project} user={user} onRate={(value) => rate(project.id, value)} onEdit={(data) => updateProject(project.id, data)} onError={setError} onNotice={setNotice} />)}</div>
  </section>;
}

function ProjectCard({
  project, user, onRate, onEdit, onError, onNotice,
}: {
  project: LocalShowcaseProject;
  user: KuiUser;
  onRate: (value: number) => void;
  onEdit: (data: ProjectFormData) => boolean;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editScreenshot, setEditScreenshot] = useState<File | null>(null);
  const [form, setForm] = useState<ProjectFormData>({
    title: project.title,
    description: project.description,
    technologies: project.technologies.join(', '),
    codeUrl: project.codeUrl,
    demoUrl: project.demoUrl,
  });
  const isOwner = project.ownerId === String(user.id);
  const screenshot = project.screenshotUrl;
  const codeUrl = safeHttpUrl(project.codeUrl);
  const demoUrl = safeHttpUrl(project.demoUrl);
  const ratings = Object.values(project.ratings);
  const averageRating = ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : 0;
  const currentRating = project.ratings[String(user.id)] || 0;

  useEffect(() => {
    setForm({
      title: project.title,
      description: project.description,
      technologies: project.technologies.join(', '),
      codeUrl: project.codeUrl,
      demoUrl: project.demoUrl,
    });
  }, [project.title, project.description, project.technologies, project.codeUrl, project.demoUrl]);

  const save = (event: FormEvent) => {
    event.preventDefault();
    onError('');
    if (editScreenshot) {
      const fileError = validateFile(editScreenshot, imageExtensions);
      if (fileError) {
        onError(fileError);
        return;
      }
    }
    const screenshotUrl = editScreenshot ? URL.createObjectURL(editScreenshot) : project.screenshotUrl;
    if (onEdit({ ...form, screenshotUrl })) {
      setEditScreenshot(null);
      setEditing(false);
    }
  };

  return <article className="workspace-record-card domain-record-card">
    {screenshot ? <img className="project-preview-image" src={screenshot} alt={`${project.title} screenshot`} loading="lazy" /> : <div className="project-preview-placeholder"><Code2 size={25} /><span>Project preview</span></div>}
    <div className="record-topline"><span className="record-type">STUDENT PROJECT</span><span className="domain-status">Published</span></div>
    <h3>{project.title}</h3>
    <p>{project.description}</p>
    {project.technologies.length > 0 && <div className="record-tags">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div>}
    <div className="project-links">
      {codeUrl && <a href={codeUrl} target="_blank" rel="noreferrer"><Code2 size={14} />Code</a>}
      {demoUrl && <a href={demoUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} />Live demo</a>}
      {!codeUrl && !demoUrl && <span>Code and demo links not added yet.</span>}
      <span>By {project.ownerName}</span>
    </div>
    <div className="project-rating" aria-label={`Current average rating ${averageRating.toFixed(1)} out of 5`}>
      <span><Star size={14} fill="currentColor" />{averageRating.toFixed(1)} <small>({ratings.length} ratings)</small></span>
      <div aria-label="Rate project from one to five stars">{[1, 2, 3, 4, 5].map((value) => <button key={value} className={value <= currentRating ? 'selected' : ''} aria-label={`Rate ${value} out of 5`} aria-pressed={currentRating === value} onClick={() => onRate(value)}><Star size={15} fill={value <= currentRating ? 'currentColor' : 'none'} /></button>)}</div>
    </div>
    {currentRating > 0 && <small className="domain-current-rating">Your active rating: {currentRating}/5. Rating again updates your existing rating.</small>}
    <div className="record-actions domain-record-actions">
      <ProjectComments project={project} user={user} onNotice={onNotice} />
      {isOwner && <button className="domain-report-button" onClick={() => setEditing((value) => !value)}><Code2 size={13} />{editing ? 'Cancel edit' : 'Edit project'}</button>}
    </div>
    {editing && isOwner && <form className="domain-inline-form" onSubmit={save}>
      <label>Title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required /></label>
      <label>Description<textarea rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} required /></label>
      <label>Technologies<input value={form.technologies} onChange={(event) => setForm((value) => ({ ...value, technologies: event.target.value }))} /></label>
      <label>Code repository<input type="url" value={form.codeUrl} onChange={(event) => setForm((value) => ({ ...value, codeUrl: event.target.value }))} /></label>
      <label>Live demo<input type="url" value={form.demoUrl} onChange={(event) => setForm((value) => ({ ...value, demoUrl: event.target.value }))} /></label>
      <label>Replace screenshot<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(event) => setEditScreenshot(event.target.files?.[0] || null)} /><small>PNG, JPG or WebP · 25 MB max.</small></label>
      <div><button className="workspace-primary-button">Save changes</button></div>
    </form>}
  </article>;
}

function ProjectComments({ project, user, onNotice }: {
  project: LocalShowcaseProject;
  user: KuiUser;
  onNotice: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [commentError, setCommentError] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const comment = body.trim();
    if (!comment) {
      setCommentError('Write a comment before posting.');
      return;
    }
    addShowcaseComment(project.id, user.name, comment);
    setBody('');
    setCommentError('');
    onNotice('Comment added to this frontend preview.');
  };
  return <div className="project-comments">
    <button className="domain-report-button" onClick={() => setOpen((value) => !value)}><MessageSquare size={13} />{open ? 'Hide comments' : `Comments (${project.comments.length})`}</button>
    {open && <div className="domain-inline-form">
      {project.comments.length ? project.comments.map((comment) => <p className="project-comment" key={comment.id}><b>{comment.author}</b>{comment.body}</p>) : <small>No comments yet. Start the discussion.</small>}
      <form onSubmit={submit}><label>Add a comment<textarea rows={2} value={body} onChange={(event) => { setBody(event.target.value); setCommentError(''); }} required maxLength={1500} /></label>{commentError && <small className="workspace-api-error" role="alert">{commentError}</small>}<button className="workspace-primary-button">Post comment<Send size={13} /></button></form>
    </div>}
  </div>;
}

export function ProjectIdeasView({ query, user }: { query: string; user: KuiUser }) {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', problem: '', solution: '', skills: '', invites: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const ideas = useProjectIdeas();
  const notifications = useProjectNotices(String(user.id), user.email);
  const searchTerms = [query, search].join(' ').toLowerCase().split(/\s+/).filter(Boolean);
  const filteredIdeas = ideas.filter((idea) => {
    const searchableText = `${idea.title} ${idea.problem} ${idea.solution} ${idea.skills.join(' ')} ${idea.ownerName}`.toLowerCase();
    return searchTerms.every((term) => searchableText.includes(term));
  });

  useEffect(() => {
    claimStarterIdea(String(user.id), user.name);
  }, [user.id, user.name]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const inviteEmails = strings(form.invites).map((email) => email.toLowerCase());
    const invalidEmail = inviteEmails.find((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    if (invalidEmail) {
      setError(`Enter a valid email address for “${invalidEmail}”.`);
      return;
    }
    createProjectIdea({
      title: form.title.trim(),
      problem: form.problem.trim(),
      solution: form.solution.trim(),
      skills: strings(form.skills),
      inviteEmails,
    }, { id: String(user.id), name: user.name, email: user.email });
    setForm({ title: '', problem: '', solution: '', skills: '', invites: '' });
    setShowForm(false);
    setNotice('Idea shared. Invitations and updates are available in this preview.');
  };

  const request = (ideaId: string, message: string) => {
    const sent = requestProjectCollaboration(ideaId, { id: String(user.id), name: user.name, email: user.email }, message);
    setNotice(sent ? 'Collaboration request sent in this preview.' : 'You already have a pending request for this idea.');
    return sent;
  };

  const decide = (ideaId: string, requestId: string, decision: 'Approved' | 'Declined') => {
    const updated = decideProjectRequest(ideaId, requestId, decision);
    setNotice(updated ? `Request ${decision.toLowerCase()}. The requester and invitees were notified in this preview.` : 'This request has already been reviewed.');
  };

  return <section className="workspace-module domain-a-view">
    <div className="workspace-module-heading">
      <div><span className="workspace-eyebrow">PROJECTS</span><h2>Project ideas &amp; collaboration</h2><p>Share the problem, solution and skills needed. Review collaboration requests from your ideas.</p></div>
      <CreateToggle open={showForm} onClick={() => setShowForm((value) => !value)} label="Share an idea" />
    </div>
    {(notice || error) && <p className={error ? 'workspace-api-error' : 'workspace-notice'} role={error ? 'alert' : 'status'}>{error || notice}</p>}
    {notifications.length > 0 && <div className="project-preview-notifications" aria-live="polite"><b>Project updates</b>{notifications.slice(0, 3).map((item) => <p key={item.id}>{item.message}</p>)}</div>}
    {showForm && <form className="workspace-create-form domain-form" onSubmit={submit}>
      <div className="domain-form-title"><h3>Share a project idea</h3><span>Preview only · changes reset when the page reloads.</span></div>
      <label>Idea title<input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} required maxLength={160} /></label>
      <label>Problem to solve<textarea rows={3} value={form.problem} onChange={(event) => setForm((value) => ({ ...value, problem: event.target.value }))} required maxLength={2000} /></label>
      <label>Proposed solution<textarea rows={3} value={form.solution} onChange={(event) => setForm((value) => ({ ...value, solution: event.target.value }))} required maxLength={2000} /></label>
      <div className="domain-form-grid">
        <label>Skills / technologies needed<input value={form.skills} onChange={(event) => setForm((value) => ({ ...value, skills: event.target.value }))} placeholder="React, UI design, Python" /></label>
        <label>Invite collaborators by email (optional)<input value={form.invites} onChange={(event) => setForm((value) => ({ ...value, invites: event.target.value }))} placeholder="name@students.kibu.ac.ke, …" /></label>
      </div>
      <div><button className="workspace-secondary-button" type="button" onClick={() => setShowForm(false)}>Cancel</button><button className="workspace-primary-button">Share idea</button></div>
    </form>}
    <div className="domain-list-controls"><label className="domain-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ideas, problems or skills…" /></label><span className="domain-result-count">{filteredIdeas.length} ideas</span></div>
    {!filteredIdeas.length && <div className="workspace-empty"><Lightbulb size={24} /><h3>{search.trim() || query.trim() ? 'No project ideas found' : 'No project ideas yet'}</h3><p>Share an idea or try another search.</p></div>}
    <div className="workspace-card-grid">{filteredIdeas.map((idea) => <IdeaCard key={idea.id} idea={idea} user={user} onRequest={request} onDecision={decide} onError={setError} />)}</div>
  </section>;
}

function IdeaCard({
  idea, user, onRequest, onDecision, onError,
}: {
  idea: LocalProjectIdea;
  user: KuiUser;
  onRequest: (ideaId: string, message: string) => boolean;
  onDecision: (ideaId: string, requestId: string, decision: 'Approved' | 'Declined') => void;
  onError: (message: string) => void;
}) {
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [showRequests, setShowRequests] = useState(false);
  const isOwner = idea.ownerId === String(user.id);
  const myRequest = idea.requests.find((request) => request.requesterId === String(user.id));
  const canRequest = !isOwner && (!myRequest || myRequest.status === 'Declined');
  const requestCollaboration = (event: FormEvent) => {
    event.preventDefault();
    onError('');
    const sent = onRequest(idea.id, requestMessage.trim());
    if (sent) {
      setRequestMessage('');
      setRequestOpen(false);
    }
  };

  return <article className="workspace-record-card domain-record-card">
    <div className="record-topline"><span className="record-type">PROJECT IDEA</span><span className="domain-status">Open for collaboration</span></div>
    <h3>{idea.title}</h3>
    <p><b>Problem:</b> {idea.problem}</p>
    <p><b>Proposed solution:</b> {idea.solution}</p>
    {idea.skills.length > 0 && <div className="record-tags">{idea.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>}
    <small className="idea-owner">Proposed by {idea.ownerName}</small>
    {idea.invitations.length > 0 && <div className="idea-invitations"><b>Invited collaborators</b>{idea.invitations.map((invitation) => <span key={invitation.email}>{invitation.email} · {invitation.status}</span>)}</div>}
    <div className="record-actions domain-record-actions">
      {canRequest && <button className="workspace-primary-button" onClick={() => setRequestOpen((value) => !value)}><Users size={14} />{requestOpen ? 'Close request' : 'Request to collaborate'}</button>}
      {myRequest && <span className="idea-request-status">Your request: {myRequest.status}</span>}
      {isOwner && <button className="workspace-secondary-button" onClick={() => setShowRequests((value) => !value)}><Users size={14} />{showRequests ? 'Hide requests' : `Review requests (${idea.requests.filter((request) => request.status === 'Pending').length})`}</button>}
    </div>
    {requestOpen && <form className="domain-inline-form" onSubmit={(event) => void requestCollaboration(event)}>
      <label>Message to the idea owner<textarea rows={3} value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} required maxLength={1000} placeholder="Tell the owner how you can help…" /></label>
      <button className="workspace-primary-button">Send collaboration request<Send size={13} /></button>
    </form>}
    {showRequests && isOwner && <div className="domain-inline-form">
      {!idea.requests.length && <small>No collaboration requests yet.</small>}
      {idea.requests.map((request) => <div className="idea-request" key={request.id}><div><b>{request.requesterName}</b><p>{request.message}</p><small>{request.status}</small></div>{request.status === 'Pending' && <div><button className="workspace-primary-button" onClick={() => onDecision(idea.id, request.id, 'Approved')}><Check size={13} />Approve</button><button className="workspace-secondary-button" onClick={() => onDecision(idea.id, request.id, 'Declined')}><X size={13} />Decline</button></div>}</div>)}
    </div>}
  </article>;
}
