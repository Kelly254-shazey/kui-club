import { AuthProvider, ThemeProvider } from '@/auth/AuthContext'
import { ToastProvider } from '@/components/ui/Toast'
import { CommandPaletteProvider } from '@/components/ui/CommandPalette'
import { AppRouter } from '@/app/Router'
import { LiveUpdatesProvider } from '@/realtime/LiveUpdates'

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LiveUpdatesProvider>
        <ToastProvider>
          <CommandPaletteProvider>
            <div className="bg-aurora" aria-hidden="true" />
            <AppRouter />
          </CommandPaletteProvider>
        </ToastProvider>
        </LiveUpdatesProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
