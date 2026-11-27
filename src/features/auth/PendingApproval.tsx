import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Clock, Mail, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Logo } from '@/components/ui/Logo'

export default function PendingApproval() {
  return (
    <div>
      <div className="brand-lockup" style={{ marginBottom: 24 }}>
        <Logo size={38} />
      </div>

      <div className="state" style={{ minHeight: 0, padding: '10px 0' }}>
        <div className="state-icon" style={{ background: 'rgba(255,196,107,.1)', borderColor: 'rgba(255,196,107,.28)', color: 'var(--warning)' }}>
          <Clock size={26} />
        </div>
        <Badge variant="warning" dot>
          Awaiting club approval
        </Badge>
        <h1 className="auth-title" style={{ textAlign: 'center' }}>Almost there</h1>
        <p className="state-msg">
          Your account was created but your department is outside Computing and Informatics. The club reviews
          these applications manually so we can keep the community focused.
        </p>

        <div className="card card-pad-sm" style={{ width: '100%', textAlign: 'left', marginTop: 6 }}>
          <div className="check-list" style={{ marginTop: 0 }}>
            {[
              'We review applications within 1–2 working days.',
              'You will get an email when a decision is made.',
              'You can browse public resources and events meanwhile.',
              'If approved, you sign in with the same email and password.',
            ].map((item) => (
              <div className="check-item" key={item}>
                <span className="check-icon"><CheckCircle2 size={10} /></span>
                <span style={{ fontSize: '0.78rem' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="stack" style={{ width: '100%', marginTop: 8 }}>
          <Button block size="lg" to="/resources">
            Browse public resources
          </Button>
          <Button block variant="ghost" to="/signin">
            Back to sign in
          </Button>
        </div>

        <div className="inline-flex dim" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8, fontSize: '0.84rem' }}>
          <span className="inline-flex" style={{ gap: 4 }}><Mail size={12} /> club@kui.ac.ke</span>
          <span className="inline-flex" style={{ gap: 4 }}><MapPin size={12} /> ICT Building, Kibabii University</span>
        </div>

        <p className="hint" style={{ marginTop: 4 }}>
          <Link to="/signin" className="inline-flex" style={{ gap: 4, color: 'var(--accent-300)' }}>
            <ArrowLeft size={12} /> Return to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
