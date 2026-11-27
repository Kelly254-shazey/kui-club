import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export default function Landing() {
  return <>
    <section className="hero"><div className="hero-bg" aria-hidden="true"><img src="/images/hero-human.jpg" alt="" /></div><div className="hero-overlay" aria-hidden="true" />
      <div className="container-wide hero-inner"><div><span className="hero-badge">Kibabii University · Computing &amp; Informatics</span><h1 className="hero-title">Where Kibabii’s builders learn, ship and rise.</h1><p className="hero-sub">A space to learn, build and connect with the KUI Informatics Club.</p><div className="hero-actions"><Button to="/events" size="lg" iconRight={<ArrowRight size={17} />}>Explore events</Button><Button to="/resources" size="lg" variant="outline">Browse resources</Button></div></div></div>
    </section>
    <section className="section"><div className="container"><div className="section-head"><div><span className="eyebrow">Explore</span><h2 className="h2">Learn and build together.</h2></div></div><div className="feature-grid">{[
      ['Academic resources', 'Browse learning materials shared by the community.', '/resources'],
      ['Projects', 'Discover projects from club members.', '/projects'],
      ['Coding groups', 'Find people to build with.', '/groups'],
      ['Project ideas', 'Explore ideas and request collaboration.', '/ideas'],
      ['Events', 'See upcoming public events.', '/events'],
    ].map(([title, text, to]) => <div className="card card-pad-lg" key={to}><h3 className="h3">{title}</h3><p className="muted">{text}</p><Button to={to} variant="ghost">Explore <ArrowRight size={16} /></Button></div>)}</div></div></section>
  </>
}
