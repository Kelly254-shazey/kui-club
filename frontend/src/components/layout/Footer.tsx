import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/auth/AuthContext'

type FooterLink = { label: string; to: string; signedIn?: boolean; admin?: boolean }

const COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: 'Learn',
    links: [
      { label: 'Academic resources', to: '/resources' },
      { label: 'Student projects', to: '/projects' },
      { label: 'Project ideas', to: '/ideas' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'Coding groups', to: '/groups' },
      { label: 'Events', to: '/events' },
      { label: 'Forums', to: '/forums' },
      { label: 'Community chat', to: '/discord' },
    ],
  },
  {
    title: 'Club',
    links: [
      { label: 'Membership', to: '/membership', signedIn: true },
      { label: 'Notifications', to: '/notifications', signedIn: true },
      { label: 'Your profile', to: '/profile', signedIn: true },
      { label: 'Club admin', to: '/admin', admin: true },
    ],
  },
]

export function Footer() {
  const { isAuthenticated, can } = useAuth()
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo size={52} subtitle="Kibabii University" />
            <p className="footer-tagline">
              The computing community of Kibabii University. We learn together, build together and open doors for
              each other.
            </p>
            <div className="footer-contact">
              <span>
                <MapPin size={14} /> Kibabii University, Bungoma, Kenya
              </span>
            </div>
          </div>

          {COLUMNS.map((column) => {
            const links = column.links.filter((link) => {
              if (link.admin && !can('admin')) return false
              if (link.signedIn && !isAuthenticated) return false
              return true
            })
            if (!links.length) return null
            return (
              <div key={column.title} className="footer-col">
                <h2>{column.title}</h2>
                <ul>
                  {links.map((link) => (
                    <li key={link.to}>
                      <Link to={link.to}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} KUI Informatics Club · Kibabii University. All rights reserved.</p>
          <p className="footer-made">
            Built by students, for students ❤️ in Kibabii
          </p>
        </div>
      </div>
    </footer>
  )
}
