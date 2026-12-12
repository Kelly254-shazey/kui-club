import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { asList, text, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback } from './shared'
import { useAction } from './useAction'

/** /admin/users — GET /users, /rbac/roles, /admin/trusted-contributors/pending and the RBAC mutations. */
export default function AdminUsers() {
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [search, setSearch] = useState('')
  const [roleUserId, setRoleUserId] = useState('')
  const [roleKey, setRoleKey] = useState('')
  const [revokeRoleId, setRevokeRoleId] = useState('')
  const [revokeReason, setRevokeReason] = useState('')

  const users = useQuery({ queryKey: ['laravel', 'admin-users'], queryFn: () => http.get<unknown>('/users') })
  const roles = useQuery({ queryKey: ['laravel', 'rbac-roles'], queryFn: () => http.get<unknown>('/rbac/roles') })
  const pending = useQuery({
    queryKey: ['laravel', 'trusted-contributors'],
    queryFn: () => http.get<unknown>('/admin/trusted-contributors/pending'),
  })

  const userList = users.data ? asList<RecordData>(users.data) : []
  const roleList = roles.data ? asList<RecordData>(roles.data) : []
  const pendingList = pending.data ? asList<RecordData>(pending.data) : []
  const filtered = search.trim()
    ? userList.filter((user) => [user.email, user.first_name, user.last_name, user.registration_no].map(text).join(' ').toLowerCase().includes(search.trim().toLowerCase()))
    : userList

  async function assignRole(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post('/rbac/assign-role', { user_id: Number(roleUserId), role_key: roleKey })
      setRoleUserId('')
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-users'] })
    }, 'Role assigned through sp_assign_user_role.')
  }

  async function revokeRole(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.post('/rbac/revoke-role', { user_role_id: Number(revokeRoleId), reason: revokeReason })
      setRevokeRoleId('')
      setRevokeReason('')
    }, 'Role revoked through sp_revoke_user_role.')
  }

  async function approve(userId: unknown) {
    await run(async () => {
      await http.post('/admin/trusted-contributors/approve', { user_id: Number(text(userId)) })
      await client.invalidateQueries({ queryKey: ['laravel', 'trusted-contributors'] })
      await client.invalidateQueries({ queryKey: ['laravel', 'admin-users'] })
    }, 'Trusted contributor approved.')
  }

  return (
    <div className="container page">
      <PageHeader title="Users & roles" description="Real accounts from /api/v1/users. Role changes call Laravel's RBAC procedures." />
      {users.isLoading && <Skeleton style={{ height: 120 }} />}
      {users.error && <ErrorState title="Could not load users" message={users.error instanceof Error ? users.error.message : undefined} onRetry={() => void users.refetch()} />}
      {Boolean(users.data) && (
        <>
          <Field label="Filter accounts" htmlFor="admin-users-search">
            <Input id="admin-users-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, email or registration number" />
          </Field>
          <p className="hint">{filtered.length} of {userList.length} accounts shown.</p>
          <div className="stack">
            {filtered.map((user) => (
              <article className="card card-pad-lg" key={text(user.user_id)}>
                <h2 className="h3">{text(user.display_name) || `${text(user.first_name)} ${text(user.last_name)}`}</h2>
                <p>{text(user.email)} · {text(user.account_status)} · user #{text(user.user_id)}</p>
                <Button size="sm" variant="ghost" onClick={() => setRoleUserId(text(user.user_id))}>Use for role assignment</Button>
              </article>
            ))}
          </div>
        </>
      )}

      <section className="card card-pad-lg stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Assign a role</h2>
        {roles.isLoading && <Skeleton style={{ height: 48 }} />}
        {roles.error && <ErrorState title="Could not load roles" message={roles.error instanceof Error ? roles.error.message : undefined} onRetry={() => void roles.refetch()} />}
        <form className="stack" onSubmit={(event) => void assignRole(event)}>
          <Field label="User id" htmlFor="admin-assign-user" required>
            <Input id="admin-assign-user" type="number" min={1} required value={roleUserId} onChange={(e) => setRoleUserId(e.target.value)} />
          </Field>
          <Field label="Role" htmlFor="admin-assign-role" required>
            <Select id="admin-assign-role" required value={roleKey} onChange={(e) => setRoleKey(e.target.value)}>
              <option value="">Choose a role…</option>
              {roleList.map((role) => <option key={text(role.role_key)} value={text(role.role_key)}>{text(role.role_name) || text(role.role_key)}</option>)}
            </Select>
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !roleKey || !roleUserId}>Assign role</Button></div>
        </form>
      </section>

      <section className="card card-pad-lg stack" style={{ marginTop: 20 }}>
        <h2 className="h2">Revoke a role assignment</h2>
        <p className="hint">
          This backend does not expose a list of role assignments, so the numeric user_role_id is
          required. The database prevents revoking the last active Super Administrator.
        </p>
        <form className="stack" onSubmit={(event) => void revokeRole(event)}>
          <Field label="Role assignment id (user_role_id)" htmlFor="admin-revoke-id" required>
            <Input id="admin-revoke-id" type="number" min={1} required value={revokeRoleId} onChange={(e) => setRevokeRoleId(e.target.value)} />
          </Field>
          <Field label="Reason" htmlFor="admin-revoke-reason" required>
            <Textarea id="admin-revoke-reason" required maxLength={500} value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} />
          </Field>
          <div><Button type="submit" variant="danger" loading={busy} disabled={busy || !revokeRoleId || !revokeReason}>Revoke role</Button></div>
        </form>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Pending trusted contributors</h2>
        {pending.isLoading && <Skeleton style={{ height: 80 }} />}
        {pending.error && <ErrorState title="Could not load pending contributors" message={pending.error instanceof Error ? pending.error.message : undefined} onRetry={() => void pending.refetch()} />}
        {Boolean(pending.data) && pendingList.length === 0 && <p className="muted">No verified contributors are awaiting approval.</p>}
        <div className="stack">
          {pendingList.map((person) => (
            <article className="card card-pad-lg" key={text(person.user_id)}>
              <p>{text(person.display_name) || `${text(person.first_name)} ${text(person.last_name)}`} · {text(person.email)}</p>
              <Button size="sm" loading={busy} disabled={busy} onClick={() => void approve(person.user_id)}>Approve contributor</Button>
            </article>
          ))}
        </div>
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
