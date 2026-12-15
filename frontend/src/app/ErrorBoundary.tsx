import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Props {
  children: ReactNode
  resetKey?: string
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Never log user content or credentials — just the error shape.
    console.error('KUI UI error:', error.name, info.componentStack?.split('\n')[1] ?? '')
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="state" role="alert">
        <div className="state-icon" style={{ color: 'var(--danger)' }}>
          <AlertTriangle size={24} />
        </div>
        <div className="state-title">This panel hit a snag</div>
        <p className="state-msg">
          Something went wrong while drawing this part of the page. The rest of the platform is still working.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Button variant="secondary" size="sm" onClick={() => this.setState({ error: null })} icon={<RotateCcw size={14} />}>
            Try this panel again
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.location.assign('/')}>
            Go home
          </Button>
        </div>
      </div>
    )
  }
}
