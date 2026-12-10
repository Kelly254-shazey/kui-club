import { Button } from '@/components/ui/Button'

/** A disabled integration, not a simulated success or an empty dataset. */
export default function Unavailable() {
  return <div className="container page"><div className="state"><h1 className="h2">Not connected yet</h1><p className="state-msg">This feature is not connected to the Laravel backend yet. No changes have been made.</p><Button to="/" variant="secondary">Back to home</Button></div></div>
}
