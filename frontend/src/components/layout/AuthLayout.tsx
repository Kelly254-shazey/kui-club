import { Outlet, Link } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <aside className="auth-visual" aria-label="About the KUI Informatics Club">
        <img src="/images/hero-human.jpg" alt="" aria-hidden="true" />
        <div className="auth-visual-overlay" />
        <div className="auth-visual-content">
          <Link to="/" className="auth-brand">
            <Logo size={44} decorative />
            <span className="sr-only">KUI home</span>
          </Link>
          <div className="auth-quote"><p>Learn, build and connect with the KUI community.</p></div>
        </div>
        <span className="auth-visual-badge">
          <Sparkles size={13} /> Kibabii University
        </span>
      </aside>

      <main className="auth-form-side">
        <div className="auth-form-top">
          <Link to="/" className="auth-back">
            <ArrowLeft size={15} /> Back to KUI
          </Link>
          <ThemeToggle />
        </div>
        <div className="auth-form-wrap">
          <Outlet />
        </div>
        <p className="auth-foot">© {new Date().getFullYear()} KUI Informatics Club · Kibabii University</p>
      </main>
    </div>
  )
}
