import { Link } from 'react-router-dom'
import { Heart, MapPin } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { label: 'Academic resources', to: '/resources' },
      { label: 'Project showcase', to: '/projects' },
      { label: 'Questions & answers', to: '/questions' },
      { label: 'Ideas & collaboration', to: '/ideas' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'Coding groups', to: '/groups' },
      { label: 'Events', to: '/events' },
      { label: 'Discord coding nights', to: '/discord' },
      { label: 'Recording archive', to: '/discord/recordings' },
    ],
  },
  {
    title: 'Club',
    links: [
      { label: 'Membership', to: '/membership' },
      { label: 'Forums', to: '/forums' },
      { label: 'Notifications', to: '/notifications' },
      { label: 'Admin console', to: '/admin' },
    ],
  },
]

export function Footer() {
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

          {COLUMNS.map((column) => (
            <div key={column.title} className="footer-col">
              <h2>{column.title}</h2>
              <ul>
                {column.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} KUI Informatics Club · Kibabii University. All rights reserved.</p>
          <p className="footer-made">
            Built by students, for students <Heart size={13} fill="currentColor" /> in Bungoma
          </p>
        </div>
      </div>
    </footer>
  )
}
