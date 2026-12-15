import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { NotConnected } from './shared'

/** Friendly pages for the parts of the club that are not switched on yet. */

export function DiscordUnavailable() {
  return (
    <NotConnected
      title="Community chat"
      description="A place to talk between meetups."
      detail="The club has not opened its chat room here yet. When it does, you will find the invite on this page. For now, the forums are the best place to ask a question."
      actions={<Button to="/forums" variant="secondary">Visit the forums</Button>}
    />
  )
}

export function RecordingsUnavailable() {
  return (
    <NotConnected
      title="Session recordings"
      description="Catch up on a session you missed."
      detail="We are not keeping a recording library here yet. Ask in the forums if you are looking for notes from a particular meetup."
      actions={<Button to="/forums" variant="secondary">Visit the forums</Button>}
    />
  )
}

export function SearchUnavailable() {
  return (
    <NotConnected
      title="Search"
      description="Looking for something specific?"
      detail="Search across everything is not ready yet. You can still browse each section, and the search box at the top will take you straight to a page by name."
      actions={<Button to="/resources" variant="secondary">Browse resources</Button>}
    />
  )
}

export function AdminPaymentsUnavailable() {
  return (
    <NotConnected
      title="Payments"
      description="Membership payments and their history."
      detail="Online payments are not open yet. The club will switch this on once payments can be confirmed safely. Until then, please speak to the club directly about joining."
      actions={<Button to="/membership" variant="secondary">See the plans</Button>}
    />
  )
}

export function AdminAuditUnavailable() {
  return (
    <NotConnected
      title="Activity log"
      description="A record of important changes."
      detail="The club keeps this record, but there is no page for it yet. If you need to check something, please ask the club administrator."
      actions={<Button to="/admin" variant="secondary">Back to the overview</Button>}
    />
  )
}

export function PendingApproval() {
  return (
    <div className="container page">
      <PageHeader title="Almost there" description="Your account is waiting to be activated." />
      <div className="card card-pad-lg stack">
        <p>
          Check your university inbox for the verification link. Some accounts also need a club
          administrator to approve them before you can sign in.
        </p>
        <p>
          We cannot show a live approval status here yet, so if you have verified your email and
          still cannot sign in, please give the club a little time or get in touch.
        </p>
        <div className="row">
          <Button to="/resend-verification" variant="secondary">Send the email again</Button>
          <Button to="/signin">Try signing in</Button>
        </div>
      </div>
    </div>
  )
}
