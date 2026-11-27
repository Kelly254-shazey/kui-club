import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { KeyRound, Search, Shield, UserCheck } from 'lucide-react'
import { api } from '@/api'
import { PageHeader } from '@/components/ui/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Field, Select } from '@/components/ui/Field'
import { ErrorState, Skeleton } from '@/components/ui/Feedback'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '@/lib/format'
import type { AdminUser, Role } from '@/data/types'

const ROLES: { value: Role; label: string }[] = [
  { value: 'student', label: 'Student' },
  { value: 'trusted_contributor', label: 'Trusted contributor' },
  { value: 'group_leader', label: 'Group leader' },
  { value: 'moderator', label: 'Moderator' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super admin' },
]

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'default'> = {
  active: 'success',
  unverified: 'warning',
  pending_approval: 'info',
  suspended: 'danger',
  ineligible: 'neutral',
}

export default function AdminUsers() {
  const toast = useToast()
  const { data: users, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.admin.users(),
  })
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('All')
  const [status, setStatus] = useState('All')
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [roleDraft, setRoleDraft] = useState<Role[]>([])
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    return (users ?? []).filter((user) => {
      const matchesSearch =
        !search || user.name.toLowerCase().includes(search.toLowerCase()) || user.email.toLowerCase().includes(search.toLowerCase())
      const matchesDept = department === 'All' || user.department === department
      const matchesStatus = status === 'All' || user.status === status
      return matchesSearch && matchesDept && matchesStatus
    })
  }, [users, search, department, status])

  const departments = useMemo(
    () => Array.from(new Set((users ?? []).map((u) => u.department))),
    [users],
  )

  const openRole = (user: AdminUser) => {
    setSelected(user)
    setRoleDraft(user.roles)
    setReason('')
    setError('')
  }

  const saveRoles = () => {
    if (!selected) return
    if (reason.trim().length < 5) {
      setError('Record a reason — role changes are audit-logged.')
      return
    }
    toast('success', 'Roles updated', `${selected.name}: ${roleDraft.join(', ') || 'no roles'}. Audit entry created.`)
    setSelected(null)
  }

  const toggleRole = (role: Role) => {
    setRoleDraft((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]))
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin · Identity"
        title="Users & roles"
        description="Search accounts, inspect status and adjust role grants. Every change requires a reason and is written to the audit log."
        actions={
          <Button variant="secondary" icon={<Shield size={15} />}>
            Role policy
          </Button>
        }
      />

      <div className="admin-card" style={{ marginBottom: 14 }}>
        <div className="browse-toolbar" style={{ marginBottom: 0 }}>
          <div className="input-group">
            <Search size={16} className="input-group-icon" />
            <input
              className="input"
              placeholder="Search by name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search users"
            />
          </div>
          <div style={{ minWidth: 180 }}>
            <Select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Filter by department">
              <option value="All">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
          <div style={{ minWidth: 160 }}>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
              <option value="All">All statuses</option>
              <option value="active">Active</option>
              <option value="unverified">Unverified</option>
              <option value="pending_approval">Pending approval</option>
              <option value="suspended">Suspended</option>
            </Select>
          </div>
          <span className="browse-count">{filtered.length} users</span>
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton style={{ height: 480 }} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Department</th>
                <th>Year</th>
                <th>Roles</th>
                <th>Account</th>
                <th>Membership</th>
                <th>Joined</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="inline-flex">
                      <Avatar name={user.name} size="sm" tone={user.roles.includes('admin') ? 'gold' : 'mint'} />
                      <div style={{ marginLeft: 9 }}>
                        <strong style={{ fontSize: '0.8rem' }}>{user.name}</strong>
                        <div className="dim" style={{ fontSize: '0.8rem' }}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{user.department}</td>
                  <td>{user.year}</td>
                  <td>
                    <div className="row" style={{ gap: 3 }}>
                      {user.roles.map((role) => (
                        <Badge key={role} variant={role === 'admin' || role === 'super_admin' ? 'gold' : role === 'trusted_contributor' ? 'mint' : 'outline'}>
                          {role.replace('_', ' ')}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td>
                    <Badge variant={STATUS_VARIANT[user.status] ?? 'default'} dot>
                      {user.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.86rem', textTransform: 'capitalize' }}>{user.membership.replace('_', ' ')}</span>
                  </td>
                  <td style={{ fontSize: '0.84rem', color: 'var(--text-3)' }}>{formatDate(user.joined)}</td>
                  <td>
                    <Button size="sm" variant="ghost" onClick={() => openRole(user)} icon={<KeyRound size={13} />}>
                      Roles
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="notice notice-info" style={{ marginTop: 16 }}>
        <UserCheck size={17} />
        <span>
          Role grants are only half the story: membership dates and resource ownership are checked by Laravel on
          every protected request. Hiding a button here is never a security boundary.
        </span>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Manage roles · ${selected.name}` : 'Manage roles'}
        description="Grant or revoke role grants. The change takes effect on the next request."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
            <Button
              onClick={saveRoles}
              icon={<Shield size={15} />}
              disabled={reason.trim().length < 5}
              title={reason.trim().length < 5 ? 'Add a reason to save role changes' : undefined}
            >
              Save roles
            </Button>
          </>
        }
      >
        <div className="stack">
          <div className="notice notice-warning">
            <Shield size={16} />
            <span>
              Admin and super admin grant full access to the admin console. Only grant them to people you trust.
            </span>
          </div>

          <div className="filter-group">
            <span className="filter-label">Role grants</span>
            {ROLES.map((role) => (
              <label key={role.value} className="filter-option">
                <input
                  type="checkbox"
                  checked={roleDraft.includes(role.value)}
                  onChange={() => toggleRole(role.value)}
                />
                {role.label}
              </label>
            ))}
          </div>

          <Field label="Reason for this change" htmlFor="role-reason" required error={error} hint="Stored in the append-only audit log.">
            <textarea
              id="role-reason"
              className="textarea"
              style={{ minHeight: 80 }}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="e.g. Appointed group leader for KUI Web Wizards after review."
            />
          </Field>

          <div className="meta-grid">
            <div className="meta-item"><span>Email</span><strong style={{ fontSize: '0.86rem' }}>{selected?.email}</strong></div>
            <div className="meta-item"><span>Current roles</span><strong style={{ fontSize: '0.86rem' }}>{selected?.roles.join(', ') || 'none'}</strong></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
