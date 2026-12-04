import { Bell, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserRole } from '../../api/endpoints';

export default function Navbar({
  title, userRole, unread, query, dark, hidden, onQueryChange, onThemeToggle, onMenuOpen,
}: {
  title: string;
  userRole: UserRole;
  unread: number;
  query: string;
  dark: boolean;
  hidden: boolean;
  onQueryChange: (value: string) => void;
  onThemeToggle: () => void;
  onMenuOpen: () => void;
}) {
  return <header className={`workspace-header${hidden ? ' workspace-header-hidden' : ''}`}>
    <button className="workspace-icon-button workspace-menu-button" onClick={onMenuOpen} aria-label="Open menu"><Menu size={20} /></button>
    <div className="workspace-heading"><span>KUI COMMUNITY</span><h1>{title}</h1></div>
    <div className="workspace-search"><Search size={16} /><input aria-label="Search this page" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search this page" />{query && <button type="button" aria-label="Clear page search" onClick={() => onQueryChange('')}><X size={14} /></button>}</div>
    <button className="workspace-icon-button" aria-label="Toggle theme" onClick={onThemeToggle}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
    <Link className="workspace-icon-button workspace-bell" aria-label={`${unread} unread notifications`} to="/app/notifications"><Bell size={18} />{unread > 0 && <i />}</Link>
    <span className="workspace-role-badge">{userRole}</span>
  </header>;
}
