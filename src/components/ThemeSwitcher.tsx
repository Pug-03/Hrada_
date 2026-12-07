import { Moon, Sun } from 'lucide-react'

import { useT } from '@/lib/i18n'
import { useTheme } from '@/store/theme'

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  const t = useT()
  const next = theme === 'light' ? 'dark' : 'light'

  return (
    <button
      onClick={() => setTheme(next)}
      aria-label={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-panel text-haze transition-colors duration-150 hover:text-text pointer-coarse:size-11"
    >
      {theme === 'light' ? <Moon size={16} aria-hidden /> : <Sun size={16} aria-hidden />}
    </button>
  )
}
