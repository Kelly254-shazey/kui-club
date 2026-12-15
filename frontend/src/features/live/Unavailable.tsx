import { Button } from '@/components/ui/Button'

/** Friendly fallback kept for older, unrouted screens. */
export default function Unavailable() {
  return (
    <div className="container page">
      <div className="state">
        <h1 className="h2">Not available yet</h1>
        <p className="state-msg">This part of the club is not open yet. Nothing has been changed.</p>
        <Button to="/" variant="secondary">Back to home</Button>
      </div>
    </div>
  )
}
