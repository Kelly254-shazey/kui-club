import type { Capability, User } from '@/data/types'

/**
 * Frontend capability helper.
 * This only decides what to SHOW. The club checks every rule before showing anything.
 */
export function can(user: User | null, capability: Capability, resource?: { owner?: string }): boolean {
  if (!user || user.accountStatus !== 'active') return false
  const roles = user.roles

  switch (capability) {
    case 'admin':
      return roles.includes('admin') || roles.includes('super_admin')
    case 'moderate':
      return roles.includes('admin') || roles.includes('super_admin') || roles.includes('moderator')
    case 'review_resource':
      return roles.includes('admin') || roles.includes('super_admin') || roles.includes('moderator')
    case 'publish_resource':
      return roles.includes('trusted_contributor') || roles.includes('admin') || roles.includes('super_admin')
    case 'manage_groups':
      return roles.includes('group_leader') || roles.includes('admin') || roles.includes('super_admin')
    case 'premium_content':
      return user.membership === 'active' || user.membership === 'expiring'
    case 'edit_own_project':
      return Boolean(resource?.owner === user.name) || roles.includes('admin') || roles.includes('super_admin')
    case 'upload_resource':
    case 'comment':
    case 'rate':
      return true
    default:
      return false
  }
}

/**
 * Where a user's own portal starts. Admins belong in the admin console;
 * everyone else belongs in the student app. Every "you are signed in, go
 * here" redirect must use this so the shell matches the role.
 */
export function homeFor(user: User | null): string {
  if (!user) return '/'
  return can(user, 'admin') ? '/admin' : '/dashboard'
}

export function isMember(user: User | null) {
  return user?.membership === 'active' || user?.membership === 'expiring'
}

export function roleLabel(user: User | null) {
  if (!user) return 'Guest'
  if (user.roles.includes('super_admin')) return 'Super Admin'
  if (user.roles.includes('admin')) return 'Administrator'
  if (user.roles.includes('moderator')) return 'Moderator'
  if (user.roles.includes('trusted_contributor')) return 'Trusted Contributor'
  if (user.roles.includes('group_leader')) return 'Group Leader'
  return 'Student'
}
