import { Moon, Sun } from 'lucide-react'

import { useT } from '@/lib/i18n'
import { switchTheme, useTheme } from '@/store/theme'

export function ThemeSwitcher() {
  const theme = useTheme((s) => s.theme)
  const t = useT()
  const next = theme === 'light' ? 'dark' : 'light'

  return (
    <button
      onClick={() => switchTheme(next)}
      aria-label={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      className="grid size-11 shrink-0 place-items-center rounded-full text-haze transition-colors duration-150 hover:bg-panel-raised hover:text-text"
    >
      {theme === 'light' ? <Moon size={20} aria-hidden /> : <Sun size={20} aria-hidden />}
    </button>
  )
}
