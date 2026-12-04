import { LogOut } from 'lucide-react';
import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import type { UserRole } from '../../api/endpoints';
import BrandLogo from '../BrandLogo';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  path: string;
  icon: ComponentType<{ size?: number }>;
  roles?: UserRole[];
}

export default function Sidebar({
  items, currentPage, userName, userRole, unread, open, onClose, onSignOut,
}: {
  items: WorkspaceNavItem[];
  currentPage: string;
  userName: string;
  userRole: UserRole;
  unread: number;
  open: boolean;
  onClose: () => void;
  onSignOut: () => void;
}) {
  return <>
    {open && <button className="workspace-scrim" aria-label="Close navigation" onClick={onClose} />}
    <aside className={`workspace-sidebar ${open ? 'workspace-sidebar-open' : ''}`}>
      <Link className="workspace-brand" to="/"><BrandLogo className="workspace-brand-logo" /><span><b>KUI</b><small>INFORMATICS CLUB</small></span></Link>
      <div className="workspace-nav-label">YOUR COMMUNITY</div>
      <nav>
        {items.map(({ id, label, path, icon: Icon }) => (
          <Link key={id} to={path} onClick={onClose} className={`workspace-nav-link ${currentPage === id ? 'selected' : ''}`}>
            <Icon size={17} /><span>{label}</span>{id === 'notifications' && unread > 0 && <i>{unread}</i>}
          </Link>
        ))}
      </nav>
      <div className="workspace-account">
        <div className="workspace-avatar">{userName.slice(0, 2).toUpperCase()}</div><div><b>{userName}</b><small>{userRole}</small></div>
        <button className="workspace-icon-button" aria-label="Sign out" onClick={onSignOut}><LogOut size={17} /></button>
      </div>
    </aside>
  </>;
}
