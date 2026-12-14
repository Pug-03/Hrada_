import { flushSync } from 'react-dom'

import { cn } from '@/lib/cn'
import { LOCALES, useLocale, useSetLocale, useT, type Locale } from '@/lib/i18n'

type Typed = (options: { update: () => void; types: string[] }) => ViewTransition

/** Typed view transitions, so the page can tell a language change from a page change. */
const typedTransitions =
  typeof document !== 'undefined' &&
  'startViewTransition' in document &&
  typeof ViewTransition !== 'undefined' &&
  'types' in ViewTransition.prototype

/** Never navigates: permissions depend on role, not on language. */
export function LanguageSwitcher() {
  const locale = useLocale()
  const setLocale = useSetLocale()
  const t = useT()

  // The old words lift away and the new ones settle in; without the API, or
  // with reduced motion, the language just changes.
  const choose = (option: Locale) => {
    if (option === locale) return
    if (!typedTransitions || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLocale(option)
      return
    }
    const start = document.startViewTransition.bind(document) as unknown as Typed
    const transition = start({ update: () => flushSync(() => setLocale(option)), types: ['locale'] })
    transition.ready.catch(() => {})
    transition.finished.catch(() => {})
  }

  return (
    <div className="lang-slide flex shrink-0 items-center" role="group" aria-label={t('locale.label')}>
      {LOCALES.map((option) => (
        <button
          key={option}
          onClick={() => choose(option)}
          aria-pressed={locale === option}
          aria-label={`${option.toUpperCase()} ${t(`locale.${option}`)}`}
          className={cn(
            'h-11 min-w-9 pointer-coarse:min-w-11 rounded-full px-2 text-micro font-semibold uppercase transition-colors duration-150',
            locale === option ? 'text-text underline decoration-2 underline-offset-[6px]' : 'text-haze hover:text-text',
          )}
        >
          {option}
        </button>
      ))}
    </div>
  )
}
