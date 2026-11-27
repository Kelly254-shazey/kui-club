import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/auth/AuthContext'

export default function Forbidden() {
  const { user, isMember } = useAuth()
  return (
    <div className="container page state-page">
      <Logo size={34} />
      <div className="state" style={{ maxWidth: 560, marginTop: 28 }}>
        <div className="state-icon" style={{ background: 'rgba(233,110,110,.1)', borderColor: 'rgba(233,110,110,.28)', color: 'var(--danger)' }}>
          <Lock size={26} />
        </div>
        <h1 className="state-title">You do not have access</h1>
        <p className="state-msg">
          {user
            ? `Signed in as ${user.name} (${user.roles.join(', ')}). This area needs a role or an active membership that your account does not have.`
            : 'This page needs an account. Sign in with your university email, or create an account if you are new.'}
        </p>
        <div className="inline-flex" style={{ gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {user ? (
            <>
              <Button variant="secondary" to="/" icon={<ArrowLeft size={15} />}>Go home</Button>
              {!isMember && <Button to="/membership">View membership</Button>}
            </>
          ) : (
            <Button to="/signin" icon={<ArrowLeft size={15} />}>Sign in</Button>
          )}
        </div>
        <div className="notice notice-info" style={{ marginTop: 18, textAlign: 'left' }}>
          <ShieldAlert size={16} />
          <span>
            If you think you should have access, email <a href="mailto:club@kui.ac.ke" style={{ color: 'var(--accent-300)' }}>club@kui.ac.ke</a> with your registration number.
          </span>
        </div>
      </div>
    </div>
  )
}
