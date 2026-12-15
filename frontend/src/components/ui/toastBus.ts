/**
 * Imperative toast bridge.
 *
 * The query cache in `main.tsx` lives outside the React tree, so it cannot
 * call `useToast()`. This module gives it a way in: `notify()` publishes to
 * whichever `ToastProvider` is mounted, and does nothing if none is — which is
 * the correct behaviour during server-side rendering and in tests.
 *
 * It lives in its own file so `Toast.tsx` keeps exporting only components
 * (fast refresh depends on that).
 */

type Listener = (kind: 'success' | 'error' | 'info', title: string, message?: string) => void

const listeners = new Set<Listener>()

export function subscribeToast(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function notify(kind: 'success' | 'error' | 'info', title: string, message?: string) {
  for (const listener of listeners) listener(kind, title, message)
}
