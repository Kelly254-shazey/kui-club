import { describe, expect, it } from 'vitest'
import { can, homeFor, isMember, roleLabel } from './capabilities'
import type { User } from '@/data/types'

// Synthetic values used only in unit tests, never shipped as application data.
const base: User = { id: '1', name: 'Test', email: 'test@example.invalid', regNo: '', department: '', year: '', roles: ['student'], accountStatus: 'active', membership: 'active', skills: [], bio: '', joinedAt: '' }
const DEMO_USERS = {
  student: base, member: base, leader: { ...base, roles: ['group_leader'] as User['roles'] },
  contributor: { ...base, roles: ['trusted_contributor'] as User['roles'] },
  admin: { ...base, roles: ['admin'] as User['roles'] },
}

function user(overrides: Partial<User>): User {
  return { ...DEMO_USERS.student, ...overrides }
}

describe('can()', () => {
  it('denies everything to a signed-out visitor', () => {
    expect(can(null, 'upload_resource')).toBe(false)
    expect(can(null, 'admin')).toBe(false)
    expect(can(null, 'comment')).toBe(false)
  })

  it('denies actions when the account is not active', () => {
    const suspended = user({ accountStatus: 'suspended' })
    expect(can(suspended, 'comment')).toBe(false)
    expect(can(suspended, 'admin')).toBe(false)
  })

  it('lets any active user comment and rate', () => {
    const student = DEMO_USERS.student
    expect(can(student, 'comment')).toBe(true)
    expect(can(student, 'rate')).toBe(true)
    expect(can(student, 'upload_resource')).toBe(true)
  })

  it('only grants admin to admin roles', () => {
    expect(can(DEMO_USERS.student, 'admin')).toBe(false)
    expect(can(DEMO_USERS.leader, 'admin')).toBe(false)
    expect(can(DEMO_USERS.admin, 'admin')).toBe(true)
    expect(can(user({ roles: ['super_admin'] }), 'admin')).toBe(true)
  })

  it('only grants moderation to admin or moderator', () => {
    expect(can(DEMO_USERS.student, 'moderate')).toBe(false)
    expect(can(DEMO_USERS.admin, 'moderate')).toBe(true)
    expect(can(user({ roles: ['moderator'] }), 'moderate')).toBe(true)
    expect(can(user({ roles: ['group_leader'] }), 'moderate')).toBe(false)
  })

  it('lets trusted contributors publish without review', () => {
    expect(can(DEMO_USERS.contributor, 'publish_resource')).toBe(true)
    expect(can(DEMO_USERS.student, 'publish_resource')).toBe(false)
    expect(can(DEMO_USERS.admin, 'publish_resource')).toBe(true)
  })

  it('restricts group management to leaders and admins', () => {
    expect(can(DEMO_USERS.leader, 'manage_groups')).toBe(true)
    expect(can(DEMO_USERS.admin, 'manage_groups')).toBe(true)
    expect(can(DEMO_USERS.student, 'manage_groups')).toBe(false)
  })

  it('gates premium content on an active or expiring membership', () => {
    expect(can(DEMO_USERS.student, 'premium_content')).toBe(true)
    expect(can(user({ membership: 'expired' }), 'premium_content')).toBe(false)
    expect(can(user({ membership: 'payment_pending' }), 'premium_content')).toBe(false)
    expect(can(user({ membership: 'expiring' }), 'premium_content')).toBe(true)
  })

  it('only lets owners (or admins) edit a project', () => {
    const owner = DEMO_USERS.student
    expect(can(owner, 'edit_own_project', { owner: owner.name })).toBe(true)
    expect(can(owner, 'edit_own_project', { owner: 'Someone Else' })).toBe(false)
    expect(can(DEMO_USERS.admin, 'edit_own_project', { owner: 'Someone Else' })).toBe(true)
  })
})

describe('isMember()', () => {
  it('treats active and expiring as membership', () => {
    expect(isMember(DEMO_USERS.student)).toBe(true)
    expect(isMember(user({ membership: 'expiring' }))).toBe(true)
    expect(isMember(user({ membership: 'expired' }))).toBe(false)
    expect(isMember(user({ membership: 'none' }))).toBe(false)
    expect(isMember(null)).toBe(false)
  })
})

describe('roleLabel()', () => {
  it('maps roles to human labels', () => {
    expect(roleLabel(null)).toBe('Guest')
    expect(roleLabel(DEMO_USERS.student)).toBe('Student')
    expect(roleLabel(DEMO_USERS.leader)).toBe('Group Leader')
    expect(roleLabel(DEMO_USERS.contributor)).toBe('Trusted Contributor')
    expect(roleLabel(DEMO_USERS.admin)).toBe('Administrator')
    expect(roleLabel(user({ roles: ['super_admin'] }))).toBe('Super Admin')
  })
})

describe('homeFor() — each identity lands in its own portal', () => {
  it('sends admins to the admin console, not the student dashboard', () => {
    expect(homeFor(DEMO_USERS.admin)).toBe('/admin')
  })

  it('sends every other signed-in role to the student app', () => {
    for (const key of ['student', 'member', 'leader', 'contributor'] as const) {
      expect(homeFor(DEMO_USERS[key])).toBe('/dashboard')
    }
  })

  it('sends a signed-out visitor to the public site', () => {
    expect(homeFor(null)).toBe('/')
  })
})
