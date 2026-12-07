import { Languages } from 'lucide-react'

import { LOCALES, useLocale, useSetLocale, useT } from '@/lib/i18n'
import { cn } from '@/lib/cn'

/**
 * Runtime language switch, next to the role switcher. Unlike the role
 * switcher this never navigates — the same screen just re-renders in the
 * other language, because permissions depend on role, not on language.
 */
export function LanguageSwitcher() {
  const locale = useLocale()
  const setLocale = useSetLocale()
  const t = useT()

  return (
    <div
      className="flex items-center gap-1 rounded-full bg-panel p-1"
      role="group"
      aria-label={t('locale.label')}
    >
      <Languages size={13} className="ml-1 text-haze max-sm:hidden" aria-hidden />
      {LOCALES.map((option) => (
        <button
          key={option}
          onClick={() => setLocale(option)}
          aria-pressed={locale === option}
          className={cn(
            'pointer-coarse:min-h-11 pointer-coarse:min-w-11 rounded-full px-3 py-1 text-micro font-semibold transition-colors duration-150',
            locale === option ? 'bg-lime text-on-lime' : 'text-haze hover:text-text',
          )}
        >
          <span className="max-sm:sr-only">{t(`locale.${option}`)}</span>
          <span className="uppercase sm:hidden" aria-hidden>
            {option}
          </span>
        </button>
      ))}
    </div>
  )
}
