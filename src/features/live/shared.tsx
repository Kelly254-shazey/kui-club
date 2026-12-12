import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'

export function ActionFeedback({ error, message }: { error?: string; message?: string }) {
  return <>{message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}</>
}

/**
 * Honest placeholder for a screen whose backend feature is genuinely missing.
 * No fabricated data, no simulated success, no disabled-but-promising buttons.
 */
export function NotConnected({
  title,
  description,
  missing,
  actions,
}: {
  title: string
  description: string
  missing: string[]
  actions?: ReactNode
}) {
  return (
    <div className="container page">
      <PageHeader title={title} description={description} />
      <div className="card card-pad-lg stack">
        <h2 className="h3">Not connected yet</h2>
        <p>
          This screen does not show data because the Laravel backend does not expose the required
          endpoints. Nothing has been simulated or changed.
        </p>
        <ul>
          {missing.map((item) => <li key={item}>{item}</li>)}
        </ul>
        {actions && <div className="row">{actions}</div>}
      </div>
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Button to={to} variant="secondary" size="sm">{children}</Button>
}
