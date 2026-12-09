import { cn } from '@/lib/cn'
import { LOCALES, useLocale, useSetLocale, useT } from '@/lib/i18n'

/** Never navigates: permissions depend on role, not on language. */
export function LanguageSwitcher() {
  const locale = useLocale()
  const setLocale = useSetLocale()
  const t = useT()

  return (
    <div className="flex shrink-0 items-center" role="group" aria-label={t('locale.label')}>
      {LOCALES.map((option) => (
        <button
          key={option}
          onClick={() => setLocale(option)}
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
