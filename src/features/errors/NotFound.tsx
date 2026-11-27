import { ArrowLeft, Compass, Home, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

export default function NotFound() {
  return (
    <div className="container page state-page">
      <Logo size={34} />
      <div className="state" style={{ maxWidth: 560, marginTop: 28 }}>
        <div className="state-icon" style={{ background: 'color-mix(in srgb, var(--accent-500) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-500) 28%, transparent)', color: 'var(--accent-400)' }}>
          <Compass size={26} />
        </div>
        <h1 className="state-title">404 — Page not found</h1>
        <p className="state-msg">
          The page you were looking for does not exist, or it moved. Links in old messages and bookmarks can break.
        </p>
        <div className="inline-flex" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button to="/" icon={<Home size={15} />}>Go home</Button>
          <Button variant="secondary" to="/search" icon={<Search size={15} />}>Search KUI</Button>
          <Button variant="ghost" to="/signin" icon={<ArrowLeft size={15} />}>Sign in</Button>
        </div>
        <p className="hint" style={{ marginTop: 10 }}>
          Think this is a mistake? <a href="mailto:club@kui.ac.ke" style={{ color: 'var(--accent-300)' }}>Tell the club</a>.
        </p>
      </div>
    </div>
  )
}
