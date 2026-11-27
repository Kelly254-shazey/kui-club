import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  CloudUpload,
  FileText,
  FileUp,
  Info,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Stepper } from '@/components/ui/Stepper'
import { useAuth } from '@/auth/AuthContext'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/api'
import { cn } from '@/lib/cn'

const TYPES = ['Lecture Notes', 'Past Paper', 'Tutorial', 'Practical', 'Journal', 'Video', 'Template']
const COURSES = ['Computer Science', 'Information Technology', 'Software Engineering']
const YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4']
const ALLOWED = ['pdf', 'docx', 'doc', 'pptx', 'mp4', 'xlsx']
const MAX_MB = 25

interface Draft {
  title: string
  type: string
  course: string
  unit: string
  year: string
  description: string
  tags: string
}

const EMPTY: Draft = {
  title: '',
  type: '',
  course: '',
  unit: '',
  year: '',
  description: '',
  tags: '',
}

interface UploadFile {
  id: string
  name: string
  size: string
  progress: number
  status: 'uploading' | 'done' | 'error'
  error?: string
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function UploadResource() {
  const { can, user } = useAuth()
  const toast = useToast()
  const trusted = can('publish_resource')
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const raw = sessionStorage.getItem('kui-resource-draft')
      return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY
    } catch {
      return EMPTY
    }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<UploadFile[]>([])
  const [dragging, setDragging] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [result, setResult] = useState<{ id: string; status: string } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [savedAt, setSavedAt] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem('kui-resource-draft', JSON.stringify(draft))
        setSavedAt(new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }))
      } catch {
        /* ignore */
      }
    }, 600)
    return () => window.clearTimeout(timer)
  }, [draft])

  const set = (key: keyof Draft, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
  }

  const validateDetails = () => {
    const next: Record<string, string> = {}
    if (draft.title.trim().length < 6) next.title = 'Give the resource a clear title (at least 6 characters).'
    if (!draft.type) next.type = 'Choose the resource type.'
    if (!draft.course) next.course = 'Choose the course.'
    if (draft.unit.trim().length < 2) next.unit = 'Which unit is this for?'
    if (!draft.year) next.year = 'Choose the academic year.'
    if (draft.description.trim().length < 20) next.description = 'Add a short description (at least 20 characters).'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const next = () => {
    if (step === 0 && !validateDetails()) {
      toast('error', 'Check the highlighted fields', 'A few details are missing before we can continue.')
      return
    }
    if (step === 1 && files.length === 0) {
      toast('error', 'Add at least one file', 'You can upload PDFs, Word documents, slides or videos.')
      return
    }
    setStep((s) => Math.min(3, s + 1))
  }

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const incoming: UploadFile[] = []
    Array.from(list).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
      if (!ALLOWED.includes(ext)) {
        toast('error', 'Unsupported file type', `${file.name} is not a PDF, Word, PowerPoint, Excel or MP4 file.`)
        return
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        toast('error', 'File too large', `${file.name} is over ${MAX_MB} MB. Split it or compress it first.`)
        return
      }
      incoming.push({
        id: `${file.name}-${Date.now()}-${incoming.length}`,
        name: file.name,
        size: formatSize(file.size),
        progress: 0,
        status: 'uploading',
      })
    })
    if (incoming.length === 0) return
    setFiles((prev) => [...prev, ...incoming])
    incoming.forEach((file) => simulateUpload(file.id))
  }

  const simulateUpload = (id: string) => {
    let progress = 0
    const timer = window.setInterval(() => {
      progress += Math.random() * 22 + 8
      if (progress >= 100) {
        window.clearInterval(timer)
        setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, progress: 100, status: 'done' } : f)))
      } else {
        setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, progress: Math.min(99, progress) } : f)))
      }
    }, 260)
  }

  const removeFile = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id))

  const publish = async () => {
    setPublishing(true)
    const response = await api.resources.upload({
      title: draft.title,
      type: draft.type,
      course: draft.course,
      description: draft.description,
      files: files.length,
    })
    setPublishing(false)
    setResult(response)
    setStep(3)
    try {
      sessionStorage.removeItem('kui-resource-draft')
    } catch {
      /* ignore */
    }
    toast(
      'success',
      trusted ? 'Resource published' : 'Upload submitted for review',
      trusted
        ? 'Your resource is live for the whole club. Thank you for contributing.'
        : 'A club reviewer will check it and publish it. You will get a notification.',
    )
  }

  const done = files.every((f) => f.status === 'done') && files.length > 0

  return (
    <div className="container page">
      <div className="page-head">
        <div className="page-head-main">
          <span className="eyebrow">Contribute</span>
          <h1 className="h1">Upload academic resource</h1>
          <p className="lead">
            Share notes, past papers or tutorials with the Kibabii community. Your upload is reviewed before it
            goes live — unless you are a trusted contributor.
          </p>
        </div>
        <div className="page-head-actions">
          {trusted && (
            <Badge variant="gold" dot>
              <BadgeCheck size={12} /> Trusted contributor · publishes instantly
            </Badge>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <Stepper
          current={step}
          steps={[
            { id: 'details', label: 'Resource details' },
            { id: 'files', label: 'Files' },
            { id: 'review', label: 'Review' },
            { id: 'done', label: 'Done' },
          ]}
        />

        <div className="form-card" style={{ marginTop: 26 }}>
          {step === 0 && (
            <>
              <div className="form-section-title">1. Resource details</div>
              <div className="form-section-desc">
                Accurate metadata helps students find your upload. Fields marked * are required.
              </div>
              <div className="form-grid">
                <Field className="span-2" label="Resource title" htmlFor="up-title" required error={errors.title}>
                  <Input
                    id="up-title"
                    value={draft.title}
                    onChange={(e) => set('title', e.target.value)}
                    placeholder="e.g. Data Structures Lecture Notes — CSC 301"
                    aria-invalid={Boolean(errors.title)}
                  />
                </Field>
                <Field label="Resource type" htmlFor="up-type" required error={errors.type}>
                  <Select id="up-type" value={draft.type} onChange={(e) => set('type', e.target.value)} aria-invalid={Boolean(errors.type)}>
                    <option value="">Select type…</option>
                    {TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Course" htmlFor="up-course" required error={errors.course}>
                  <Select id="up-course" value={draft.course} onChange={(e) => set('course', e.target.value)}>
                    <option value="">Select course…</option>
                    {COURSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Course unit / code" htmlFor="up-unit" required error={errors.unit}>
                  <Input
                    id="up-unit"
                    value={draft.unit}
                    onChange={(e) => set('unit', e.target.value)}
                    placeholder="e.g. CSC 301 · Data Structures"
                  />
                </Field>
                <Field label="Academic year" htmlFor="up-year" required error={errors.year}>
                  <Select id="up-year" value={draft.year} onChange={(e) => set('year', e.target.value)}>
                    <option value="">Select year…</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  className="span-2"
                  label="Description"
                  htmlFor="up-desc"
                  required
                  error={errors.description}
                  hint="What does it cover? Who is it for? Include the exam year for past papers."
                >
                  <Textarea
                    id="up-desc"
                    value={draft.description}
                    onChange={(e) => set('description', e.target.value)}
                    placeholder="A clear, honest description helps students decide whether to download."
                    style={{ minHeight: 120 }}
                  />
                </Field>
                <Field
                  className="span-2"
                  label="Tags"
                  htmlFor="up-tags"
                  hint="Comma-separated. Good tags: course code, topic, exam year."
                >
                  <Input
                    id="up-tags"
                    value={draft.tags}
                    onChange={(e) => set('tags', e.target.value)}
                    placeholder="data structures, algorithms, exam prep"
                  />
                </Field>
              </div>
              <div className="wizard-actions">
                <span className="hint">
                  {savedAt ? `Draft autosaved at ${savedAt}` : 'Your draft autosaves as you type.'}
                </span>
                <div className="row">
                  <Button variant="ghost" to="/resources">
                    Cancel
                  </Button>
                  <Button onClick={next} iconRight={<ArrowRight size={16} />}>
                    Continue to files
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="form-section-title">2. Add your files</div>
              <div className="form-section-desc">
                PDF, Word, PowerPoint, Excel or MP4. Up to {MAX_MB} MB per file. You can add several files at once.
              </div>

              <div
                className="dropzone"
                data-drag={dragging}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragging(false)
                  addFiles(e.dataTransfer.files)
                }}
                onClick={() => inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
                }}
                aria-label="Choose files to upload"
              >
                <div className="dropzone-icon">
                  <CloudUpload size={22} />
                </div>
                <div className="dropzone-title">Drag &amp; drop files here</div>
                <div className="dropzone-hint">or click to browse · PDF, DOCX, PPTX, MP4 · max {MAX_MB} MB each</div>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  hidden
                  accept=".pdf,.docx,.doc,.pptx,.mp4,.xlsx"
                  onChange={(e) => addFiles(e.target.files)}
                />
              </div>

              {files.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  {files.map((file) => (
                    <div className="file-row" key={file.id}>
                      <span className="file-row-icon">
                        <FileText size={16} />
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="file-row-name">{file.name}</div>
                        <div className="file-row-size">{file.size}</div>
                        {file.status === 'uploading' && (
                          <div className="progress" style={{ marginTop: 5 }}>
                            <span style={{ width: `${file.progress}%` }} />
                          </div>
                        )}
                      </div>
                      {file.status === 'done' && <CheckCircle2 size={17} style={{ color: 'var(--success)' }} />}
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => removeFile(file.id)}
                        aria-label={`Remove ${file.name}`}
                        style={{ padding: 5, color: 'var(--text-3)' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="notice notice-info" style={{ marginTop: 18 }}>
                <Info size={17} />
                <span>
                  Files are uploaded to secure object storage. The database stores only metadata and storage keys
                  — never assume a file URL is public.
                </span>
              </div>

              <div className="wizard-actions">
                <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => setStep(0)}>
                  Back to details
                </Button>
                <Button onClick={next} disabled={!done} iconRight={<ArrowRight size={16} />}>
                  {done ? 'Review upload' : 'Uploading…'}
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="form-section-title">3. Review your upload</div>
              <div className="form-section-desc">
                Check everything before publishing. You can still edit the details.
              </div>

              <div className="stack">
                <div className="card card-pad-sm">
                  <div className="inline-flex" style={{ justifyContent: 'space-between', width: '100%' }}>
                    <strong style={{ fontSize: '0.95rem' }}>{draft.title}</strong>
                    <Badge variant="neutral">{draft.type}</Badge>
                  </div>
                  <p className="dim" style={{ fontSize: '0.8rem', marginTop: 6 }}>
                    {draft.course} · {draft.unit} · {draft.year}
                  </p>
                  <p className="muted" style={{ fontSize: '0.82rem', marginTop: 8 }}>
                    {draft.description}
                  </p>
                  {draft.tags && (
                    <div className="row" style={{ marginTop: 8, gap: 5 }}>
                      {draft.tags.split(',').map((tag) => (
                        <span key={tag} className="tag">
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card card-pad-sm">
                  <div className="dash-card-head" style={{ marginBottom: 8 }}>
                    <h2 className="h3" style={{ fontSize: '0.9rem' }}>
                      Files ({files.length})
                    </h2>
                    <span className="badge badge-success">
                      <CheckCircle2 size={11} /> uploaded
                    </span>
                  </div>
                  {files.map((file) => (
                    <div className="inline-flex" key={file.id} style={{ justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
                      <span className="inline-flex" style={{ gap: 7, fontSize: '0.78rem' }}>
                        <FileUp size={13} /> {file.name}
                      </span>
                      <span className="dim" style={{ fontSize: '0.84rem' }}>
                        {file.size}
                      </span>
                    </div>
                  ))}
                </div>

                <div className={cn('notice', trusted ? 'notice-success' : 'notice-warning')}>
                  {trusted ? <BadgeCheck size={18} /> : <Info size={18} />}
                  <span>
                    {trusted
                      ? 'Because you are a trusted contributor, this resource will publish immediately with a verified badge.'
                      : 'Your upload will be reviewed by the club before publication. You will be notified when it is approved or if changes are needed.'}
                  </span>
                </div>
              </div>

              <div className="wizard-actions">
                <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => setStep(1)}>
                  Back to files
                </Button>
                <div className="inline-flex">
                  <Button variant="ghost" onClick={() => setStep(0)}>
                    Edit details
                  </Button>
                  <Button onClick={publish} loading={publishing} icon={<UploadCloud size={16} />}>
                    {trusted ? 'Publish resource' : 'Submit for review'}
                  </Button>
                </div>
              </div>
            </>
          )}

          {step === 3 && result && (
            <div className="state" style={{ minHeight: 320 }}>
              <div className="state-icon" style={{ color: 'var(--accent-400)', background: 'color-mix(in srgb, var(--accent-500) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-500) 30%, transparent)' }}>
                <CheckCircle2 size={30} />
              </div>
              <h2 className="h2" style={{ marginTop: 4 }}>
                {trusted ? 'Your resource is live' : 'Upload submitted for review'}
              </h2>
              <p className="state-msg" style={{ maxWidth: 440 }}>
                {trusted
                  ? 'The resource is now available to the whole club. Thank you for contributing to the library.'
                  : 'A club reviewer will check your upload and publish it. You will get a notification with the outcome — usually within 48 hours.'}
              </p>
              <div className="inline-flex" style={{ marginTop: 10, gap: 8 }}>
                <Badge variant={trusted ? 'success' : 'warning'} dot>
                  {trusted ? 'Published' : 'In review'}
                </Badge>
                <Badge variant="outline">Reference {result.id.slice(-6).toUpperCase()}</Badge>
              </div>
              <div className="row" style={{ marginTop: 16 }}>
                <Button to="/resources" icon={<FileText size={15} />}>
                  Back to library
                </Button>
                <Button variant="ghost" onClick={() => { setStep(0); setDraft(EMPTY); setFiles([]); setResult(null) }}>
                  Upload another
                </Button>
              </div>
            </div>
          )}
        </div>

        <p className="hint" style={{ textAlign: 'center', marginTop: 16 }}>
          Uploading as <strong>{user?.name}</strong> · {user?.email}
        </p>
      </div>
    </div>
  )
}
