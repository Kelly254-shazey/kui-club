import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'

export function ActionFeedback({ error, message }: { error?: string; message?: string }) {
  return <>{message && <p role="status">{message}</p>}{error && <p role="alert">{error}</p>}</>
}

/** A friendly, honest page for something the club has not switched on yet. */
export function NotConnected({
  title,
  description,
  detail,
  actions,
}: {
  title: string
  description: string
  detail: string
  actions?: ReactNode
}) {
  return (
    <div className="container page">
      <PageHeader title={title} description={description} />
      <div className="card card-pad-lg stack">
        <h2 className="h3">Not available yet</h2>
        <p>{detail}</p>
        {actions && <div className="row">{actions}</div>}
      </div>
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Button to={to} variant="secondary" size="sm">{children}</Button>
}
