import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { asList, text, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

function display(value: unknown): string {
  if (typeof value === 'string') return value
  try { return JSON.stringify(value) } catch { return text(value) }
}
function parseValue(value: string): unknown {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try { return JSON.parse(trimmed) } catch { /* send as plain text */ }
  }
  return value
}

/** /admin/settings — site settings, feature flags, departments and email domain policies. */
export default function AdminSettings() {
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [settingKey, setSettingKey] = useState('')
  const [settingValue, setSettingValue] = useState('')
  const [flagKey, setFlagKey] = useState('')
  const [flagEnabled, setFlagEnabled] = useState(false)
  const [rollout, setRollout] = useState('')
  const [departmentCode, setDepartmentCode] = useState('')
  const [departmentName, setDepartmentName] = useState('')
  const [policyDomain, setPolicyDomain] = useState('')
  const [policyDepartmentId, setPolicyDepartmentId] = useState('')
  const [policyNotes, setPolicyNotes] = useState('')
  const [policyRequiresReg, setPolicyRequiresReg] = useState(true)
  const [policyManualApproval, setPolicyManualApproval] = useState(false)

  const settings = useQuery({ queryKey: ['laravel', 'admin-settings'], queryFn: () => http.get<unknown>('/admin/settings') })
  const flags = useQuery({ queryKey: ['laravel', 'admin-flags'], queryFn: () => http.get<unknown>('/admin/feature-flags') })
  const departments = useQuery({ queryKey: ['laravel', 'admin-departments'], queryFn: () => http.get<unknown>('/admin/departments') })
  const policies = useQuery({ queryKey: ['laravel', 'admin-email-policies'], queryFn: () => http.get<unknown>('/admin/email-domain-policies') })

  const settingList = settings.data ? asList<RecordData>(settings.data) : []
  const flagList = flags.data ? asList<RecordData>(flags.data) : []
  const departmentList = departments.data ? asList<RecordData>(departments.data) : []
  const policyList = policies.data ? asList<RecordData>(policies.data) : []

  async function saveSetting(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.put(`/admin/settings/${encodeURIComponent(settingKey)}`, { setting_value: parseValue(settingValue) })
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-settings'] })
    }, 'Platform setting updated.')
  }

  async function saveFlag(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.put(`/admin/feature-flags/${encodeURIComponent(flagKey)}`, {
        is_enabled: flagEnabled,
        ...(rollout ? { rollout_percent: Number(rollout) } : {}),
      })
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-flags'] })
    }, 'Feature flag updated.')
  }

  async function createDepartment(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post('/admin/departments', { department_code: departmentCode, department_name: departmentName })
      setDepartmentCode(''); setDepartmentName('')
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-departments'] })
    }, 'Department created.')
  }

  async function toggleDepartment(id: unknown, active: boolean) {
    await run(async () => {
      await http.patch(`/admin/departments/${encodeURIComponent(text(id))}/status`, { is_active: !active })
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-departments'] })
    }, 'Department status updated.')
  }

  async function createPolicy(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post('/admin/email-domain-policies', {
        email_domain: policyDomain,
        ...(policyDepartmentId ? { department_id: Number(policyDepartmentId) } : {}),
        requires_registration_no: policyRequiresReg,
        requires_manual_approval: policyManualApproval,
        ...(policyNotes ? { policy_notes: policyNotes } : {}),
      })
      setPolicyDomain(''); setPolicyNotes('')
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-email-policies'] })
    }, 'Email domain policy created. Review its scope with a DBA before enabling registration.')
  }

  return (
    <div className="container page">
      <PageHeader title="Settings" description="Platform settings, feature flags, departments and approved email domains from Laravel." />
      <p className="hint">All changes here are real writes. Settings and flags are audit-logged by database triggers.</p>

      <section className="stack" style={{ marginTop: 20 }}>
        <h2 className="h2">Site settings</h2>
        {settings.isLoading && <Skeleton style={{ height: 100 }} />}
        {settings.error && <ErrorState title="Could not load settings" message={settings.error instanceof Error ? settings.error.message : undefined} onRetry={() => void settings.refetch()} />}
        <div className="stack">
          {settingList.map((setting) => (
            <article className="card card-pad-lg" key={text(setting.setting_key)}>
              <h3 className="h3">{text(setting.setting_key)}</h3>
              <p>{display(setting.setting_value)}</p>
              {setting.description != null && <p className="hint">{text(setting.description)}</p>}
              <Button size="sm" variant="ghost" onClick={() => { setSettingKey(text(setting.setting_key)); setSettingValue(display(setting.setting_value)) }}>Edit this setting</Button>
            </article>
          ))}
        </div>
        <form className="card card-pad-lg stack" onSubmit={(event) => void saveSetting(event)}>
          <Field label="Setting key" htmlFor="admin-setting-key" required>
            <Input id="admin-setting-key" required value={settingKey} onChange={(e) => setSettingKey(e.target.value)} />
          </Field>
          <Field label="Value" htmlFor="admin-setting-value" required hint="JSON objects/arrays, numbers, booleans and plain text are accepted.">
            <Textarea id="admin-setting-value" required value={settingValue} onChange={(e) => setSettingValue(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !settingKey}>Update setting</Button></div>
        </form>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Feature flags</h2>
        {flags.isLoading && <Skeleton style={{ height: 80 }} />}
        {flags.error && <ErrorState title="Could not load feature flags" message={flags.error instanceof Error ? flags.error.message : undefined} onRetry={() => void flags.refetch()} />}
        <div className="stack">
          {flagList.map((flag) => (
            <article className="card card-pad-lg" key={text(flag.feature_key)}>
              <h3 className="h3">{text(flag.feature_key)}</h3>
              <p>{flag.is_enabled ? 'Enabled' : 'Disabled'} · rollout {text(flag.rollout_percent)}%</p>
              {flag.description != null && <p className="hint">{text(flag.description)}</p>}
              <Button size="sm" variant="ghost" onClick={() => { setFlagKey(text(flag.feature_key)); setFlagEnabled(Boolean(flag.is_enabled)); setRollout(text(flag.rollout_percent)) }}>Edit this flag</Button>
            </article>
          ))}
        </div>
        <form className="card card-pad-lg stack" onSubmit={(event) => void saveFlag(event)}>
          <Field label="Flag key" htmlFor="admin-flag-key" required>
            <Input id="admin-flag-key" required value={flagKey} onChange={(e) => setFlagKey(e.target.value)} />
          </Field>
          <label><input type="checkbox" checked={flagEnabled} onChange={(e) => setFlagEnabled(e.target.checked)} /> Enabled</label>
          <Field label="Rollout percent" htmlFor="admin-flag-rollout">
            <Input id="admin-flag-rollout" type="number" min={0} max={100} value={rollout} onChange={(e) => setRollout(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !flagKey}>Update flag</Button></div>
        </form>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Departments</h2>
        <p className="hint">
          The development backend requires registration to send a department_id and validates that
          the email and registration number begin with that department's code. Provision the
          correct codes before enabling registration (see the migration runbook).
        </p>
        {departments.isLoading && <Skeleton style={{ height: 80 }} />}
        {departments.error && <ErrorState title="Could not load departments" message={departments.error instanceof Error ? departments.error.message : undefined} onRetry={() => void departments.refetch()} />}
        <div className="stack">
          {departmentList.map((department) => (
            <article className="card card-pad-lg" key={text(department.department_id)}>
              <h3 className="h3">{text(department.department_name)} ({text(department.department_code)})</h3>
              <p>Department #{text(department.department_id)} · {department.is_active ? 'Active' : 'Inactive'}</p>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => void toggleDepartment(department.department_id, Boolean(department.is_active))}>
                {department.is_active ? 'Deactivate' : 'Activate'}
              </Button>
            </article>
          ))}
        </div>
        <form className="card card-pad-lg stack" onSubmit={(event) => void createDepartment(event)}>
          <Field label="Department code" htmlFor="admin-department-code" required hint="Used as the email/registration prefix, e.g. COM.">
            <Input id="admin-department-code" required maxLength={30} value={departmentCode} onChange={(e) => setDepartmentCode(e.target.value)} />
          </Field>
          <Field label="Department name" htmlFor="admin-department-name" required>
            <Input id="admin-department-name" required maxLength={150} value={departmentName} onChange={(e) => setDepartmentName(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy}>Create department</Button></div>
        </form>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Email domain policies</h2>
        {policies.isLoading && <Skeleton style={{ height: 80 }} />}
        {policies.error && <ErrorState title="Could not load email domain policies" message={policies.error instanceof Error ? policies.error.message : undefined} onRetry={() => void policies.refetch()} />}
        <div className="stack">
          {policyList.map((policy) => (
            <article className="card card-pad-lg" key={text(policy.domain_policy_id)}>
              <h3 className="h3">{text(policy.email_domain)}</h3>
              <p>{policy.is_allowed ? 'Allowed' : 'Blocked'} · department #{text(policy.department_id) || 'global'} · registration no: {policy.requires_registration_no ? 'required' : 'not required'} · manual approval: {policy.requires_manual_approval ? 'yes' : 'no'}</p>
              {policy.policy_notes != null && <p className="hint">{text(policy.policy_notes)}</p>}
            </article>
          ))}
        </div>
        <form className="card card-pad-lg stack" onSubmit={(event) => void createPolicy(event)}>
          <Field label="Email domain" htmlFor="admin-policy-domain" required hint="Without @, e.g. student.kibu.ac.ke.">
            <Input id="admin-policy-domain" required maxLength={190} value={policyDomain} onChange={(e) => setPolicyDomain(e.target.value)} />
          </Field>
          <Field label="Department id (optional; blank = global policy)" htmlFor="admin-policy-department">
            <Input id="admin-policy-department" type="number" min={1} value={policyDepartmentId} onChange={(e) => setPolicyDepartmentId(e.target.value)} />
          </Field>
          <label><input type="checkbox" checked={policyRequiresReg} onChange={(e) => setPolicyRequiresReg(e.target.checked)} /> Requires registration number</label>
          <label><input type="checkbox" checked={policyManualApproval} onChange={(e) => setPolicyManualApproval(e.target.checked)} /> Requires manual approval</label>
          <Field label="Policy notes" htmlFor="admin-policy-notes">
            <Textarea id="admin-policy-notes" maxLength={500} value={policyNotes} onChange={(e) => setPolicyNotes(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !policyDomain}>Create policy</Button></div>
        </form>
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
