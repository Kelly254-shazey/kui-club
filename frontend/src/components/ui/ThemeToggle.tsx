import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/auth/AuthContext'
import { cn } from '@/lib/cn'

/** A clearly labelled control so the current theme is never a mystery. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const light = theme === 'light'
  const label = light ? 'Switch to dark mode' : 'Switch to light mode'
  return (
    <button
      type="button"
      className={cn('btn btn-icon btn-ghost', 'theme-toggle')}
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={light}
      title={label}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
      <span className="theme-toggle-label">{light ? 'Dark' : 'Light'}</span>
    </button>
  )
}
