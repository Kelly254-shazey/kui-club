import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { http } from '@/api/http'
import { asList, text, unwrap } from '@/api/laravel'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback, BackLink } from './shared'
import { useAction } from './useAction'

type Category = { category_id: number; category_key: string; category_name: string; description?: string | null }
type Created = { publication_status?: string; resource?: { content_id?: number; id?: number } }

const RESOURCE_TYPES = [
  ['lecture_note', 'Lecture note'], ['past_paper', 'Past paper'], ['journal', 'Journal'],
  ['tutorial', 'Tutorial'], ['practical', 'Practical'], ['video_tutorial', 'Video tutorial'],
  ['reference', 'Reference'], ['other', 'Other'],
]
const SHARING_POLICIES = [
  ['club_approved', 'Club approved'], ['author_owned', 'Author owned'],
  ['licensed', 'Licensed'], ['restricted', 'Restricted'],
]

/** POST /api/v1/resources — real Laravel endpoint (JSON or multipart with `file`). */
export default function ResourceUpload() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const { busy, error, message, run } = useAction()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [resourceType, setResourceType] = useState('lecture_note')
  const [sharingPolicy, setSharingPolicy] = useState('author_owned')
  const [publicationYear, setPublicationYear] = useState('')
  const [externalUrl, setExternalUrl] = useState('')
  const [copyrightNote, setCopyrightNote] = useState('')
  const [changeSummary, setChangeSummary] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [createdId, setCreatedId] = useState('')

  const categories = useQuery({
    queryKey: ['laravel', 'resource-categories'],
    queryFn: () => http.get<unknown>('/resources/categories'),
  })
  const list = categories.data ? asList<Category>(categories.data) : []

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!categoryId) return
    const ok = await run(async () => {
      let result: { data: Created }
      if (file) {
        const form = new FormData()
        form.append('title', title)
        form.append('description', description)
        form.append('category_id', categoryId)
        form.append('resource_type', resourceType)
        form.append('sharing_policy', sharingPolicy)
        if (publicationYear) form.append('publication_year', publicationYear)
        if (copyrightNote) form.append('copyright_note', copyrightNote)
        if (changeSummary) form.append('change_summary', changeSummary)
        if (externalUrl) form.append('external_url', externalUrl)
        form.append('file', file)
        result = await http.form<{ data: Created }>('POST', '/resources', form)
      } else {
        result = await http.post<{ data: Created }>('/resources', {
          title,
          description: description || null,
          category_id: Number(categoryId),
          resource_type: resourceType,
          sharing_policy: sharingPolicy,
          publication_year: publicationYear ? Number(publicationYear) : null,
          external_url: externalUrl,
          copyright_note: copyrightNote || null,
          change_summary: changeSummary || null,
        })
      }
      const created = unwrap<Created>(result)
      const id = created?.resource?.content_id ?? created?.resource?.id
      if (id) setCreatedId(String(id))
    }, 'Resource submitted to the platform.')
    if (ok) setFile(null)
  }

  return (
    <div className="container page">
      <BackLink to="/resources">← Resources</BackLink>
      <PageHeader
        title="Share an academic resource"
        description="Creates a real resource through POST /api/v1/resources."
      />
      {!can('upload_resource') && (
        <p className="hint" role="status">
          Your account may not have the resources.upload and content.publish_own permissions.
          Laravel is the final authority and will reject the request if you do not.
        </p>
      )}
      {categories.isLoading && <Skeleton style={{ height: 80 }} />}
      {categories.error && (
        <ErrorState title="Could not load categories" message={categories.error instanceof Error ? categories.error.message : undefined} onRetry={() => void categories.refetch()} />
      )}
      <form className="card card-pad-lg stack" onSubmit={(event) => void submit(event)}>
        <Field label="Title" htmlFor="resource-upload-title" required>
          <Input id="resource-upload-title" required maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="resource-upload-description">
          <Textarea id="resource-upload-description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Category" htmlFor="resource-upload-category" required hint="Loaded from /resources/categories.">
          <Select id="resource-upload-category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose a category…</option>
            {list.map((category) => (
              <option key={category.category_id} value={category.category_id}>{text(category.category_name)}</option>
            ))}
          </Select>
        </Field>
        <Field label="Resource type" htmlFor="resource-upload-type" required>
          <Select id="resource-upload-type" value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
            {RESOURCE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Sharing policy" htmlFor="resource-upload-policy" required>
          <Select id="resource-upload-policy" value={sharingPolicy} onChange={(e) => setSharingPolicy(e.target.value)}>
            {SHARING_POLICIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Publication year" htmlFor="resource-upload-year">
          <Input id="resource-upload-year" type="number" min={1} max={9999} value={publicationYear} onChange={(e) => setPublicationYear(e.target.value)} />
        </Field>
        <Field label="External URL" htmlFor="resource-upload-url" hint="Required when you do not attach a file. Use a full https:// URL.">
          <Input id="resource-upload-url" type="url" maxLength={1000} value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} required={!file} />
        </Field>
        <Field label="File (optional)" htmlFor="resource-upload-file" hint="PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX or MP4.">
          <Input id="resource-upload-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.mp4" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        {file && (
          <p className="hint">
            Attached files are stored with scan_status = pending. No malware-scan worker is configured in
            this backend, so the attachment will stay quarantined and will not be downloadable until a
            reviewed scanner releases it. Prefer an external URL if you need the resource available now.
          </p>
        )}
        <Field label="Copyright note" htmlFor="resource-upload-copyright">
          <Textarea id="resource-upload-copyright" maxLength={1000} value={copyrightNote} onChange={(e) => setCopyrightNote(e.target.value)} />
        </Field>
        <Field label="Change summary" htmlFor="resource-upload-summary">
          <Input id="resource-upload-summary" maxLength={1000} value={changeSummary} onChange={(e) => setChangeSummary(e.target.value)} />
        </Field>
        <ActionFeedback error={error} message={message} />
        <div className="row">
          <Button type="submit" loading={busy} disabled={busy || !categoryId || !list.length}>Submit resource</Button>
          {createdId && <Button variant="secondary" onClick={() => navigate(`/resources/${createdId}`)}>View resource</Button>}
        </div>
      </form>
    </div>
  )
}
