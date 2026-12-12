import { useCallback, useState } from 'react'
import { formatHttpError } from '@/api/http'

/** Local state for a server action: never shows success unless the call succeeded. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const run = useCallback(async (action: () => Promise<unknown>, success = 'Saved.') => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(success)
      return true
    } catch (err) {
      setError(formatHttpError(err, 'The request could not be completed.'))
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, message, setMessage, setError, run }
}
