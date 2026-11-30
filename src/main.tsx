import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HttpError } from './api/http'
import { notify } from './components/ui/toastBus'

import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/600.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/600.css'

import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import './styles/assistant.css'
import './styles/legibility.css'

import { App } from './App'
import { ErrorBoundary } from './app/ErrorBoundary'

/** One toast per distinct failure, so a screen with four queries that all
 *  500 at once does not stack four identical messages. */
const reported = new Set<string>()
function reportQueryError(error: unknown) {
  const message =
    error instanceof HttpError ? error.message : 'We could not load that. Please try again.'
  if (reported.has(message)) return
  reported.add(message)
  window.setTimeout(() => reported.delete(message), 10_000)
  notify('error', 'Something went wrong', message)
}

const queryClient = new QueryClient({
  // Nothing fails silently. Pages render their own inline error states where
  // the failure is local; this catches the background queries nobody is
  // listening to (unread counts, palette results, session lookups).
  queryCache: new QueryCache({ onError: reportQueryError }),
  mutationCache: new MutationCache({ onError: reportQueryError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
)
