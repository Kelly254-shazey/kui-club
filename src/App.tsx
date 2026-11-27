import { AuthProvider, ThemeProvider } from '@/auth/AuthContext'
import { ToastProvider } from '@/components/ui/Toast'
import { CommandPaletteProvider } from '@/components/ui/CommandPalette'
import { AppRouter } from '@/app/Router'

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <CommandPaletteProvider>
            <div className="bg-aurora" aria-hidden="true" />
            <AppRouter />
          </CommandPaletteProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
