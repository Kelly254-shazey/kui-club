import { ArrowRight } from 'lucide-react'
import { useAuth } from '@/auth/AuthContext'
import { Button } from '@/components/ui/Button'

const pathways = [
  { title: 'Academic resources', text: 'Find learning materials shared by the community.', action: 'Browse resources', to: '/resources' },
  { title: 'Projects', text: 'Discover what club members are building.', action: 'Explore projects', to: '/projects' },
  { title: 'Coding groups', text: 'Find people to learn and build with.', action: 'Find a group', to: '/groups' },
  { title: 'Project ideas', text: 'Explore ideas and request collaboration.', action: 'Explore ideas', to: '/ideas' },
  { title: 'Events', text: 'See upcoming public events.', action: 'Explore events', to: '/events' },
]

export default function Landing() {
  const { isAuthenticated } = useAuth()

  return <>
    <section className="hero home-hero" aria-labelledby="home-title">
      <div className="hero-bg" aria-hidden="true"><img src="/images/hero-human.jpg" alt="" /></div>
      <div className="hero-overlay" aria-hidden="true" />
      <div className="container-wide hero-inner"><div className="home-hero-copy">
        <p className="home-kicker">KUI Informatics Club <span aria-hidden="true">·</span> Kibabii University</p>
        <h1 className="hero-title" id="home-title">Learn tech.<br />{' '}Build together.</h1>
        <p className="hero-sub">Kibabii’s community for students who want to learn, share ideas and build projects together.</p>
        <div className="hero-actions">
          <Button to={isAuthenticated ? '/dashboard' : '/signup'} size="lg" iconRight={<ArrowRight size={17} />}>{isAuthenticated ? 'Go to dashboard' : 'Join the club'}</Button>
          <Button to="/resources" size="lg" variant="outline">Explore resources</Button>
        </div>
        {!isAuthenticated && <p className="home-hero-note">Register with your Kibabii student email.</p>}
      </div></div>
    </section>
    <section className="section" aria-labelledby="explore-title"><div className="container">
      <div className="section-head"><div><span className="eyebrow">Find your place</span><h2 className="h2" id="explore-title">There’s more to learn together.</h2><p className="muted">Explore the resources, projects and people that make up the club.</p></div></div>
      <div className="feature-grid">{pathways.map(({ title, text, action, to }) => <div className="card card-pad-lg" key={to}><h3 className="h3">{title}</h3><p className="muted">{text}</p><Button to={to} variant="ghost" iconRight={<ArrowRight size={16} />}>{action}</Button></div>)}</div>
    </div></section>
  </>
}
