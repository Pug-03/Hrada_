import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { useT } from '@/lib/i18n'
import { homeFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

/** A mistyped address is not a permission problem, so it does not say it is one. */
export default function NotFound() {
  const session = useSession() as unknown as Session
  const t = useT()

  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="text-title font-semibold">{t('notFound.title')}</h1>
      <p className="mt-2 text-body text-haze">{t('notFound.body')}</p>
      <Link to={homeFor(session)} className="mt-6 inline-block">
        <Button variant="primary">{t('denied.home')}</Button>
      </Link>
    </div>
  )
}
