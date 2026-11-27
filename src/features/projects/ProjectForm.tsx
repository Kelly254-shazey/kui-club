import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Eye, Info, Save, Send } from 'lucide-react'
import { api } from '@/api'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { TagInput } from '@/components/ui/TagInput'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'

const CATEGORIES = ['Web Application', 'Mobile App', 'Developer Tool', 'Security Tool', 'Learning Tool', 'Data / AI', 'Hardware / IoT', 'Game']
const YEARS = ['2024', '2025', '2026', '2027']

interface FormState {
  title: string
  tagline: string
  category: string
  academicYear: string
  description: string
  technologies: string[]
  cover: string
  gallery: string
  repoUrl: string
  demoUrl: string
  status: 'draft' | 'published'
}

const EMPTY: FormState = {
  title: '',
  tagline: '',
  category: '',
  academicYear: '2026',
  description: '',
  technologies: [],
  cover: '',
  gallery: '',
  repoUrl: '',
  demoUrl: '',
  status: 'draft',
}

export default function ProjectForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState('')

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', id],
    queryFn: () => api.projects.get(id ?? ''),
    enabled: isEdit,
  })

  useEffect(() => {
    if (project && isEdit) {
      setForm({
        title: project.title,
        tagline: project.tagline,
        category: project.category,
        academicYear: project.academicYear,
        description: project.description,
        technologies: project.technologies,
        cover: project.cover,
        gallery: project.gallery.join(', '),
        repoUrl: project.repoUrl ?? '',
        demoUrl: project.demoUrl ?? '',
        status: project.status === 'draft' ? 'draft' : 'published',
      })
    }
  }, [project, isEdit])

  useEffect(() => {
    if (isEdit) return
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem('kui-project-draft', JSON.stringify(form))
        setSavedAt(new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }))
      } catch {
        /* ignore */
      }
    }, 700)
    return () => window.clearTimeout(timer)
  }, [form, isEdit])

  useEffect(() => {
    if (isEdit) return
    try {
      const raw = sessionStorage.getItem('kui-project-draft')
      if (raw) setForm((prev) => ({ ...prev, ...JSON.parse(raw) }))
    } catch {
      /* ignore */
    }
  }, [isEdit])

  const set = (key: keyof FormState, value: string | string[]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key as string]: '' }))
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (form.title.trim().length < 3) next.title = 'Give the project a name.'
    if (form.tagline.trim().length < 10) next.tagline = 'Add a one-line tagline (at least 10 characters).'
    if (!form.category) next.category = 'Choose a category.'
    if (form.description.trim().length < 30) next.description = 'Describe the problem, solution and impact (at least 30 characters).'
    if (form.technologies.length === 0) next.technologies = 'Add at least one technology tag.'
    if (form.cover && !/^https?:\/\/|^\/images\//.test(form.cover)) next.cover = 'Use a full URL or a platform image path.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (asDraft: boolean) => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to publish', 'You need a verified student account to share a project.')
      return
    }
    if (!validate()) {
      toast('error', 'Check the form', 'A few required fields need attention.')
      return
    }
    setSaving(true)
    await new Promise((r) => setTimeout(r, 800))
    setSaving(false)
    if (!asDraft) {
      try {
        sessionStorage.removeItem('kui-project-draft')
      } catch {
        /* ignore */
      }
      toast('success', isEdit ? 'Project updated' : 'Project published', 'Your project is live in the showcase.')
    } else {
      toast('info', 'Draft saved', 'You can come back and finish it anytime.')
    }
  }

  if (isEdit && isLoading) {
    return (
      <div className="container page">
        <Skeleton style={{ height: 40, marginBottom: 20 }} />
        <Skeleton style={{ height: 420 }} />
      </div>
    )
  }

  if (isEdit && error) {
    return (
      <div className="container page">
        <ErrorState title="Could not load the project" message="It may have been removed." />
      </div>
    )
  }

  return (
    <div className="container page">
      <div className="page-head">
        <div className="page-head-main">
          <span className="eyebrow">{isEdit ? 'Edit project' : 'Share your work'}</span>
          <h1 className="h1">{isEdit ? 'Edit project' : 'Publish a project'}</h1>
          <p className="lead">
            Show the problem, the build and the team. A good project page gets better feedback — and better
            collaborators.
          </p>
        </div>
        <div className="page-head-actions">
          <Link to={isEdit ? `/projects/${id}` : '/projects'} className="btn btn-ghost btn-sm">
            <ArrowLeft size={14} /> Cancel
          </Link>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="form-card">
          <div className="form-section-title">Project basics</div>
          <div className="form-section-desc">The essentials that appear on the card and the detail page.</div>

          <div className="form-grid">
            <Field className="span-2" label="Project title" htmlFor="pf-title" required error={errors.title}>
              <Input
                id="pf-title"
                value={form.title}
                onChange={(e) => set('title', e.target.value)}
                placeholder="e.g. CampusCart — a campus marketplace"
              />
            </Field>
            <Field className="span-2" label="Tagline" htmlFor="pf-tagline" required error={errors.tagline} hint="One sentence that makes someone want to click.">
              <Input
                id="pf-tagline"
                value={form.tagline}
                onChange={(e) => set('tagline', e.target.value)}
                placeholder="A marketplace for Kibabii students, by Kibabii students."
              />
            </Field>
            <Field label="Category" htmlFor="pf-category" required error={errors.category}>
              <Select id="pf-category" value={form.category} onChange={(e) => set('category', e.target.value)}>
                <option value="">Select category…</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Academic year" htmlFor="pf-year">
              <Select id="pf-year" value={form.academicYear} onChange={(e) => set('academicYear', e.target.value)}>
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
              htmlFor="pf-desc"
              required
              error={errors.description}
              hint="Markdown is supported. Cover the problem, your approach, the hardest bug and what you learned."
            >
              <Textarea
                id="pf-desc"
                style={{ minHeight: 170 }}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder={'## Problem\n\n## What we built\n\n- Feature one\n- Feature two\n\n## What we learned'}
              />
            </Field>
            <Field className="span-2" label="Technologies" required error={errors.technologies} hint="Press Enter after each tag.">
              <TagInput
                id="pf-tech"
                value={form.technologies}
                onChange={(tags) => set('technologies', tags)}
                placeholder="React, Laravel, MySQL…"
              />
            </Field>
          </div>
        </div>

        <div className="form-card" style={{ marginTop: 16 }}>
          <div className="form-section-title">Media &amp; links</div>
          <div className="form-section-desc">Screenshots, repository and live demo. All optional, but they help.</div>
          <div className="form-grid">
            <Field className="span-2" label="Cover image URL" htmlFor="pf-cover" error={errors.cover} hint="Use a 16:9 image. Platform images like /images/projects.webp work for demos.">
              <Input
                id="pf-cover"
                value={form.cover}
                onChange={(e) => set('cover', e.target.value)}
                placeholder="/images/projects.webp"
              />
            </Field>
            {form.cover && (
              <div className="span-2" style={{ marginTop: -4 }}>
                <img
                  src={form.cover}
                  alt="Cover preview"
                  style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--line)' }}
                />
              </div>
            )}
            <Field className="span-2" label="Gallery image URLs" htmlFor="pf-gallery" hint="Comma-separated. Each becomes a screenshot in the carousel.">
              <Input
                id="pf-gallery"
                value={form.gallery}
                onChange={(e) => set('gallery', e.target.value)}
                placeholder="/images/projects.webp, /images/library.webp"
              />
            </Field>
            <Field label="Repository URL" htmlFor="pf-repo">
              <Input
                id="pf-repo"
                type="url"
                value={form.repoUrl}
                onChange={(e) => set('repoUrl', e.target.value)}
                placeholder="https://github.com/your-org/project"
              />
            </Field>
            <Field label="Live demo URL" htmlFor="pf-demo">
              <Input
                id="pf-demo"
                type="url"
                value={form.demoUrl}
                onChange={(e) => set('demoUrl', e.target.value)}
                placeholder="https://your-demo.kui.club"
              />
            </Field>
          </div>
        </div>

        <div className="notice notice-info" style={{ marginTop: 16 }}>
          <Info size={17} />
          <span>
            Projects are published under your name. You can edit or unpublish later from the project page. Do not
            commit secrets to a public repository.
          </span>
        </div>

        <div className="wizard-actions">
          <span className="hint">
            {!isEdit && savedAt ? `Draft autosaved at ${savedAt}` : isEdit ? `Editing ${form.title}` : 'Draft autosaves as you type.'}
          </span>
          <div className="row">
            <Button variant="ghost" onClick={() => submit(true)} icon={<Save size={15} />} disabled={saving}>
              Save draft
            </Button>
            <Button onClick={() => submit(false)} loading={saving} icon={<Send size={15} />}>
              {form.status === 'draft' ? 'Publish project' : 'Update project'}
            </Button>
          </div>
        </div>

        <p className="inline-flex hint" style={{ marginTop: 12, gap: 6 }}>
          <Eye size={12} /> Preview uses the same layout as the live page
        </p>
      </div>
    </div>
  )
}
