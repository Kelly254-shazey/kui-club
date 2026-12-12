import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { BackLink, NotConnected } from './shared'

/**
 * Honest states for screens whose backend features are missing on purpose.
 * These deliberately do not render fake lists, prices, statistics or actions.
 */

export function DiscordUnavailable() {
  return (
    <NotConnected
      title="Discord"
      description="Community chat is not connected to the platform."
      missing={[
        'No Discord or recordings API endpoint exists in the Laravel backend.',
        'There is no configured invitation URL or recording storage integration.',
      ]}
      actions={<Button to="/" variant="ghost">Back to home</Button>}
    />
  )
}

export function RecordingsUnavailable() {
  return (
    <NotConnected
      title="Session recordings"
      description="There is no recordings library in this backend."
      missing={[
        'No recording list, upload or playback endpoint is exposed.',
        'Object storage and malware scanning are not configured for recordings.',
      ]}
      actions={<BackLink to="/">Back to home</BackLink>}
    />
  )
}

export function SearchUnavailable() {
  return (
    <NotConnected
      title="Search"
      description="Global content search is not connected. The command palette only filters page links."
      missing={[
        'There is no cross-domain search endpoint in the Laravel API.',
        'Individual lists support server-side search filters, but no unified index exists.',
      ]}
      actions={<Button to="/resources" variant="secondary">Browse resources</Button>}
    />
  )
}

export function AdminPaymentsUnavailable() {
  return (
    <NotConnected
      title="Payments"
      description="Payment administration is intentionally unavailable."
      missing={[
        'Checkout is disabled until a provider-approved webhook verifier is implemented.',
        'There is no payment list, refund or reconciliation endpoint for administrators.',
        'Never activate memberships from a browser redirect; only a verified webhook may do that.',
      ]}
      actions={<Button to="/membership" variant="secondary">View membership plans</Button>}
    />
  )
}

export function AdminAuditUnavailable() {
  return (
    <NotConnected
      title="Audit log"
      description="The immutable audit trail exists in MySQL but is not exposed through the API."
      missing={[
        'No /admin/audit endpoint is registered in routes/api.php.',
        'v_audit_log_admin is a database view; give read access to a reviewed admin tool instead of inventing an API here.',
      ]}
      actions={<Button to="/admin" variant="secondary">Back to overview</Button>}
    />
  )
}

export function PendingApproval() {
  return (
    <div className="container page">
      <PageHeader title="Waiting for approval" description="Your account is not active yet." />
      <div className="card card-pad-lg stack">
        <p>
          Registration is only complete after you verify your university email. Some accounts also
          require an administrator to approve them (for example trusted contributors). This backend
          does not expose an endpoint that reports your approval state, so the platform cannot show a
          live status here without inventing one.
        </p>
        <ul>
          <li>Open the verification link sent to your email, or request a new one.</li>
          <li>If your domain requires manual approval, an administrator must approve your account.</li>
          <li>Sign in after your account is active.</li>
        </ul>
        <div className="row">
          <Button to="/resend-verification" variant="secondary">Resend verification</Button>
          <Button to="/signin">Sign in</Button>
        </div>
      </div>
    </div>
  )
}
