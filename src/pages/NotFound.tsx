import { ButtonLink } from '@/components/ui/Button'
import { useT } from '@/lib/i18n'
import { homeFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

/** A mistyped address is not a permission problem, so it does not say it is one. */
export default function NotFound() {
  const session = useSession() as unknown as Session
  const t = useT()

  return (
    <div className="max-w-2xl py-12 sm:py-20">
      <h1 className="text-display leading-[1.2] font-semibold tracking-[-0.02em]">{t('notFound.title')}</h1>
      <p className="mt-4 text-body text-haze">{t('notFound.body')}</p>
      <ButtonLink variant="primary" to={homeFor(session)} className="mt-8 min-h-12 px-6 text-body">
        {t('denied.home')}
      </ButtonLink>
    </div>
  )
}
