import type { ReactNode } from 'react';
import type { KuiUser, UserRole } from '../../api/endpoints';

interface AccessGateProps {
  user: KuiUser | null;
  roles?: UserRole[];
  premium?: boolean;
  children: ReactNode;
}

export function hasAccess(user: KuiUser | null, roles: UserRole[] = [], premium = false) {
  if (!user) return false;
  if (roles.length && !roles.includes(user.role)) return false;
  return !premium || user.membership_status === 'active';
}

export default function AccessGate({ user, roles, premium, children }: AccessGateProps) {
  if (hasAccess(user, roles, premium)) return children;
  return (
    <section className="access-denied" role="status">
      <h2>{premium && user ? 'Active membership required' : 'You do not have access to this section'}</h2>
      <p>Access is checked again by the server for every protected request.</p>
    </section>
  );
}
