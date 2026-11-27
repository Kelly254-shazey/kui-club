import { Home, RefreshCw, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

export default function OfflinePage() {
  return (
    <div className="container page state-page">
      <Logo size={34} />
      <div className="state" style={{ maxWidth: 560, marginTop: 28 }}>
        <div className="state-icon" style={{ background: 'rgba(255,196,107,.1)', borderColor: 'rgba(255,196,107,.28)', color: 'var(--warning)' }}>
          <WifiOff size={26} />
        </div>
        <h1 className="state-title">You are offline</h1>
        <p className="state-msg">
          We could not reach the server. Check your connection and try again — anything you typed is still here.
        </p>
        <div className="inline-flex" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button onClick={() => window.location.reload()} icon={<RefreshCw size={15} />}>Try again</Button>
          <Button variant="secondary" to="/" icon={<Home size={15} />}>Go home</Button>
        </div>
        <p className="hint" style={{ marginTop: 8 }}>
          Still stuck? Email <a href="mailto:club@kui.ac.ke" style={{ color: 'var(--accent-300)' }}>club@kui.ac.ke</a> or visit the ICT Building lab.
        </p>
      </div>
    </div>
  )
}
