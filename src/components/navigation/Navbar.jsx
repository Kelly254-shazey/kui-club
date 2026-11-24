import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Menu, X, User } from 'lucide-react';
import { useState } from 'react';

const publicLinks = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
  { name: 'Resources', path: '/resources' },
  { name: 'Projects', path: '/projects' },
  { name: 'Questions', path: '/questions' },
  { name: 'Events', path: '/events' },
  { name: 'Groups', path: '/groups' },
  { name: 'Membership', path: '/membership' },
  { name: 'Contact', path: '/contact' },
];

const protectedLinks = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Profile', path: '/profile' },
  { name: 'Notifications', path: '/notifications' },
];

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const authLinks = isAuthenticated
    ? [
        { name: 'Logout', onClick: logout },
      ]
    : [
        { name: 'Login', path: '/login' },
        { name: 'Register', path: '/register' },
      ];

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/" className="brand-link">
            <img
              src="/kibabii-logo.jpg"
              alt="Kibabii University crest"
              className="university-logo"
            />
            <div>
              <h2>KUI Computing Club</h2>
              <p>Kibabii University</p>
            </div>
          </Link>
        </div>

        <div className="navbar-menu">
          {(isAuthenticated ? protectedLinks : publicLinks)
            .map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
              >
                {link.name}
              </Link>
            ))}
          {authLinks.map((link) => (
            link.path ? (
              <Link
                key={link.name}
                to={link.path}
                className={`nav-link ${location.pathname === link.path ? 'active' : ''}`}
              >
                {link.name}
              </Link>
            ) : (
              <button
                key={link.name}
                onClick={link.onClick}
                className="nav-link nav-link-button"
              >
                {link.name}
              </button>
            )
          ))}
        </div>

        <div className="navbar-actions">
          {isAuthenticated && user && (
            <button className="nav-button nav-profile">
              <User size={20} />
              <span>{user.display_name || user.first_name}</span>
            </button>
          )}
          <button className="mobile-menu-toggle" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="navbar-mobile-menu">
          {(isAuthenticated ? protectedLinks : publicLinks)
            .map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className="mobile-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            ))}
          {authLinks.map((link) => (
            link.path ? (
              <Link
                key={link.name}
                to={link.path}
                className="mobile-nav-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.name}
              </Link>
            ) : (
              <button
                key={link.name}
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (link.onClick) link.onClick();
                }}
                className="mobile-nav-link mobile-nav-link-button"
              >
                {link.name}
              </button>
            )
          ))}
        </div>
      )}
    </nav>
  );
}
