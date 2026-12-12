import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { http } from '@/api/http'
import { parsePage, text, type RecordData } from '@/api/laravel'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { ActionFeedback, BackLink } from './shared'
import { useAction } from './useAction'

/**
 * /groups/{id}/manage — the real group-management endpoints:
 * GET join-requests, PATCH join-requests/{id}/review, GET members,
 * DELETE members, PATCH co-leader, PATCH leadership, PUT group, POST leave.
 */
export default function GroupManage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { busy, error, message, run } = useAction()
  const [decisionNote, setDecisionNote] = useState('')
  const [newLeaderId, setNewLeaderId] = useState('')
  const [coLeaderId, setCoLeaderId] = useState('')
  const [removeId, setRemoveId] = useState('')
  const [groupName, setGroupName] = useState('')
  const [slug, setSlug] = useState('')
  const [objective, setObjective] = useState('')
  const [description, setDescription] = useState('')
  const [teamSize, setTeamSize] = useState('')
  const [visibility, setVisibility] = useState('public')

  const requests = useQuery({
    queryKey: ['laravel', 'group-requests', id],
    queryFn: () => http.get<unknown>(`/groups/${encodeURIComponent(id)}/join-requests`),
  })
  const members = useQuery({
    queryKey: ['laravel', 'group-members', id],
    queryFn: () => http.get<unknown>(`/groups/${encodeURIComponent(id)}/members`),
  })
  const group = useQuery({
    queryKey: ['laravel', 'group-detail', id],
    queryFn: () => http.get<{ data: { group?: RecordData } }>(`/groups/${encodeURIComponent(id)}`),
  })

  const requestItems = requests.data ? parsePage<RecordData>(requests.data).items : []
  const memberItems = members.data ? parsePage<RecordData>(members.data).items : []
  const details = group.data?.data?.group

  async function review(requestId: unknown, decision: 'accept' | 'reject') {
    await run(async () => {
      await http.patch(`/groups/join-requests/${encodeURIComponent(text(requestId))}/review`, {
        decision,
        note: decisionNote || null,
      })
      setDecisionNote('')
      await client.invalidateQueries({ queryKey: ['laravel', 'group-requests', id] })
      await client.invalidateQueries({ queryKey: ['laravel', 'group-members', id] })
    }, `Join request ${decision}ed.`)
  }

  async function transferLeadership(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.patch(`/groups/${encodeURIComponent(id)}/leadership`, { new_leader_id: Number(newLeaderId) })
      setNewLeaderId('')
    }, 'Leadership transferred.')
  }

  async function assignCoLeader(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.patch(`/groups/${encodeURIComponent(id)}/co-leader`, { member_user_id: Number(coLeaderId) })
      setCoLeaderId('')
    }, 'Co-leader assigned.')
  }

  async function removeMember(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.delete(`/groups/${encodeURIComponent(id)}/members`, { body: { member_user_id: Number(removeId) } })
      setRemoveId('')
      await client.invalidateQueries({ queryKey: ['laravel', 'group-members', id] })
    }, 'Member removed.')
  }

  async function saveGroup(event: FormEvent) {
    event.preventDefault()
    await run(async () => {
      await http.put(`/groups/${encodeURIComponent(id)}`, {
        group_name: groupName,
        slug,
        objective,
        description: description || null,
        team_size_limit: Number(teamSize),
        visibility,
      })
      await client.invalidateQueries({ queryKey: ['laravel', 'group-detail', id] })
    }, 'Group details updated.')
  }

  async function leave() {
    await run(async () => {
      await http.post(`/groups/${encodeURIComponent(id)}/leave`)
      navigate('/groups')
    }, 'You left the group.')
  }

  return (
    <div className="container page">
      <BackLink to={`/groups/${id}`}>← Back to group</BackLink>
      <PageHeader title="Manage coding group" description={`Group #${id}. Laravel checks that you are the leader or hold groups.manage_any.`} />
      {group.isLoading && <Skeleton style={{ height: 80 }} />}
      {group.error && <ErrorState title="Could not load the group" message={group.error instanceof Error ? group.error.message : undefined} onRetry={() => void group.refetch()} />}
      {details && (
        <div className="card card-pad-lg">
          <h2 className="h3">{text(details.group_name)}</h2>
          <p>Visibility: {text(details.visibility)} · Members: {text(details.active_member_count ?? details.member_count)}</p>
        </div>
      )}

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Join requests</h2>
        {requests.isLoading && <Skeleton style={{ height: 80 }} />}
        {requests.error && <ErrorState title="Could not load join requests" message={requests.error instanceof Error ? requests.error.message : undefined} onRetry={() => void requests.refetch()} />}
        {Boolean(requests.data) && requestItems.length === 0 && <p className="muted">No pending join requests.</p>}
        <div className="stack">
          {requestItems.map((request, index) => {
            const requestId = text(request.join_request_id ?? request.request_id ?? request.group_join_request_id ?? index)
            return (
              <article className="card card-pad-lg" key={requestId}>
                <h3 className="h3">Request #{requestId}</h3>
                <p>{text(request.display_name ?? request.user_name)} · {text(request.status)} · {text(request.message)}</p>
                <div className="row">
                  <Button size="sm" disabled={busy} onClick={() => void review(requestId, 'accept')}>Accept</Button>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => void review(requestId, 'reject')}>Reject</Button>
                </div>
              </article>
            )
          })}
        </div>
        <Field label="Review note (applied to the next decision)" htmlFor="group-review-note">
          <Textarea id="group-review-note" maxLength={1000} value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} />
        </Field>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Members</h2>
        {members.isLoading && <Skeleton style={{ height: 80 }} />}
        {members.error && <ErrorState title="Could not load members" message={members.error instanceof Error ? members.error.message : undefined} onRetry={() => void members.refetch()} />}
        {Boolean(members.data) && memberItems.length === 0 && <p className="muted">No active members reported.</p>}
        <div className="stack">
          {memberItems.map((member, index) => (
            <article className="card card-pad-lg" key={text(member.user_id) || index}>
              <p>{text(member.display_name ?? member.name ?? member.user_id)} · {text(member.member_role ?? member.role)}</p>
              <Button size="sm" variant="ghost" onClick={() => setCoLeaderId(text(member.user_id))}>Use as co-leader</Button>
              <Button size="sm" variant="ghost" onClick={() => setNewLeaderId(text(member.user_id))}>Use as new leader</Button>
              <Button size="sm" variant="ghost" onClick={() => setRemoveId(text(member.user_id))}>Use for removal</Button>
            </article>
          ))}
        </div>
        <form className="card card-pad-lg stack" onSubmit={(event) => void removeMember(event)}>
          <Field label="Remove member (user id)" htmlFor="group-remove-id" required>
            <Input id="group-remove-id" type="number" min={1} required value={removeId} onChange={(e) => setRemoveId(e.target.value)} />
          </Field>
          <div><Button type="submit" variant="danger" loading={busy} disabled={busy || !removeId}>Remove member</Button></div>
        </form>
        <form className="card card-pad-lg stack" onSubmit={(event) => void assignCoLeader(event)}>
          <Field label="Assign co-leader (user id)" htmlFor="group-coleader-id" required>
            <Input id="group-coleader-id" type="number" min={1} required value={coLeaderId} onChange={(e) => setCoLeaderId(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !coLeaderId}>Assign co-leader</Button></div>
        </form>
        <form className="card card-pad-lg stack" onSubmit={(event) => void transferLeadership(event)}>
          <Field label="Transfer leadership (user id)" htmlFor="group-leader-id" required hint="A leader cannot leave a group before transferring leadership.">
            <Input id="group-leader-id" type="number" min={1} required value={newLeaderId} onChange={(e) => setNewLeaderId(e.target.value)} />
          </Field>
          <div><Button type="submit" loading={busy} disabled={busy || !newLeaderId}>Transfer leadership</Button></div>
        </form>
      </section>

      <section className="stack" style={{ marginTop: 24 }}>
        <h2 className="h2">Group details</h2>
        <form className="card card-pad-lg stack" onSubmit={(event) => void saveGroup(event)}>
          <Field label="Name" htmlFor="group-manage-name" required>
            <Input id="group-manage-name" required maxLength={180} value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder={details ? text(details.group_name) : ''} />
          </Field>
          <Field label="Slug" htmlFor="group-manage-slug" required>
            <Input id="group-manage-slug" required maxLength={200} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder={details ? text(details.slug) : ''} />
          </Field>
          <Field label="Objective" htmlFor="group-manage-objective" required>
            <Textarea id="group-manage-objective" required value={objective} onChange={(e) => setObjective(e.target.value)} placeholder={details ? text(details.objective) : ''} />
          </Field>
          <Field label="Description" htmlFor="group-manage-description">
            <Textarea id="group-manage-description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Team size limit" htmlFor="group-manage-size" required>
            <Input id="group-manage-size" type="number" min={1} max={65535} required value={teamSize} onChange={(e) => setTeamSize(e.target.value)} />
          </Field>
          <Field label="Visibility" htmlFor="group-manage-visibility">
            <Select id="group-manage-visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)}>
              <option value="public">Public</option><option value="members">Members</option><option value="private">Private</option>
            </Select>
          </Field>
          <div className="row">
            <Button type="submit" loading={busy} disabled={busy}>Save group</Button>
            <Button variant="ghost" loading={busy} disabled={busy} onClick={() => void leave()}>Leave group</Button>
          </div>
        </form>
      </section>
      <ActionFeedback error={error} message={message} />
    </div>
  )
}
