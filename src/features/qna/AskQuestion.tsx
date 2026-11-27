import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, HelpCircle, Send } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { TagInput } from '@/components/ui/TagInput'
import { MarkdownView } from '@/lib/markdown'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'

const COURSES = ['Web Development', 'Data Structures', 'Computer Networks', 'Software Engineering', 'Career', 'General']

export default function AskQuestion() {
  const { isAuthenticated } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [course, setCourse] = useState('')
  const [preview, setPreview] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)

  // Duplicate suggestions read from the same source as the Q&A list.
  const { data: allQuestions = [] } = useQuery({
    queryKey: ['questions', 'duplicate-scan'],
    queryFn: () => api.questions.list({}),
  })

  const duplicates = title.trim().length > 6
    ? allQuestions
        .filter((q) => {
          const words = title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)
          return words.some((w) => q.title.toLowerCase().includes(w))
        })
        .slice(0, 3)
    : []

  const submit = async () => {
    if (!isAuthenticated) {
      toast('info', 'Sign in to ask', 'Create a free account to post a question.')
      return
    }
    const next: Record<string, string> = {}
    if (title.trim().length < 10) next.title = 'Make the title specific (at least 10 characters).'
    if (body.trim().length < 20) next.body = 'Add the details — what have you tried, and what went wrong?'
    if (tags.length === 0) next.tags = 'Add at least one tag so others can find it.'
    setErrors(next)
    if (Object.keys(next).length > 0) {
      toast('error', 'Almost there', 'A few fields need attention before you can post.')
      return
    }
    setSending(true)
    const result = await api.questions.ask({ title, body, tags })
    setSending(false)
    toast('success', 'Question posted', 'The community has been notified. You will get an answer soon.')
    navigate(`/questions/${result.id}`)
  }

  return (
    <div className="container page">
      <div className="page-head">
        <div className="page-head-main">
          <span className="eyebrow">Domain B · Q&amp;A</span>
          <h1 className="h1">Ask a question</h1>
          <p className="lead">
            A good question gets a good answer. Be specific, show what you tried, and use code blocks where it
            helps.
          </p>
        </div>
        <div className="page-head-actions">
          <Link to="/questions" className="btn btn-ghost btn-sm">
            Cancel
          </Link>
        </div>
      </div>

      <div className="detail-hero" style={{ alignItems: 'start' }}>
        <div className="form-card">
          <Field label="Title" htmlFor="ask-title" required error={errors.title} hint="Be specific. “How do I centre a div?” beats “CSS help”.">
            <Input
              id="ask-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                setErrors((prev) => ({ ...prev, title: '' }))
              }}
              placeholder="e.g. How do I implement refresh tokens in a React + Laravel app?"
              aria-invalid={Boolean(errors.title)}
            />
          </Field>

          {duplicates.length > 0 && (
            <div className="notice notice-info" style={{ marginTop: 12 }}>
              <HelpCircle size={16} />
              <div>
                <strong style={{ fontSize: '0.8rem' }}>Similar questions already asked</strong>
                <ul style={{ marginTop: 4, paddingLeft: 16, listStyle: 'disc' }}>
                  {duplicates.map((q) => (
                    <li key={q.id} style={{ fontSize: '0.88rem', marginTop: 2 }}>
                      <Link to={`/questions/${q.id}`} style={{ color: 'var(--accent-300)' }}>
                        {q.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            <div className="tabs" style={{ marginBottom: 10 }}>
              <button type="button" className="tab" data-active={!preview} onClick={() => setPreview(false)}>
                Write
              </button>
              <button type="button" className="tab" data-active={preview} onClick={() => setPreview(true)}>
                Preview
              </button>
            </div>
            {preview ? (
              <div className="answer-text card card-pad-sm" style={{ minHeight: 180 }}>
                {body.trim() ? <MarkdownView content={body} /> : <p className="dim">Nothing to preview yet.</p>}
              </div>
            ) : (
              <Field label="Details" htmlFor="ask-body" required error={errors.body} hint="Markdown and ```code blocks``` are supported. Include error messages and what you tried.">
                <Textarea
                  id="ask-body"
                  style={{ minHeight: 220 }}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value)
                    setErrors((prev) => ({ ...prev, body: '' }))
                  }}
                  placeholder={'Describe the problem.\n\n```\nPaste the error or code here.\n```\n\nWhat have you tried so far?'}
                />
              </Field>
            )}
          </div>

          <div className="form-grid" style={{ marginTop: 16 }}>
            <Field label="Tags" required error={errors.tags} hint="Press Enter after each tag.">
              <TagInput value={tags} onChange={setTags} placeholder="React, authentication, Laravel…" />
            </Field>
            <Field label="Course / area" htmlFor="ask-course">
              <Select id="ask-course" value={course} onChange={(e) => setCourse(e.target.value)}>
                <option value="">Choose…</option>
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="wizard-actions">
            <span className="hint">
              <AlertCircle size={12} style={{ display: 'inline', marginRight: 4 }} />
              Do not post passwords, tokens or personal data.
            </span>
            <div className="row">
              <Button variant="ghost" to="/questions">
                Cancel
              </Button>
              <Button onClick={submit} loading={sending} icon={<Send size={15} />}>
                Post question
              </Button>
            </div>
          </div>
        </div>

        <aside className="detail-aside">
          <div className="card">
            <h2 className="card-title">Writing a good question</h2>
            <div className="check-list" style={{ marginTop: 12 }}>
              {[
                'Summarise the problem in the title.',
                'Explain what you expected and what happened.',
                'Include the smallest code sample that reproduces it.',
                'Add the versions and error messages.',
                'Check the club resources before asking.',
              ].map((tip) => (
                <div className="check-item" key={tip}>
                  <span className="check-icon">
                    <CheckCircle2 size={11} />
                  </span>
                  <span style={{ fontSize: '0.78rem' }}>{tip}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h2 className="card-title">Formatting</h2>
            <div className="answer-text" style={{ marginTop: 10 }}>
              <p className="dim" style={{ fontSize: '0.88rem' }}>
                Use <code>**bold**</code> for emphasis, <code>`code`</code> for inline code and triple backticks
                for blocks:
              </p>
              <pre>{'```js\nconst answer = 42;\n```'}</pre>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
