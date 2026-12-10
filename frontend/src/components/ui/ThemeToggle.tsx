import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/auth/AuthContext'
import { IconButton } from './Button'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  return (
    <IconButton
      label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </IconButton>
  )
}
