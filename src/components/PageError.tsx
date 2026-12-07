import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useT } from '@/lib/i18n'
import { homeFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

/** What a screen that threw is replaced with. The header and nav stay usable. */
export function PageError() {
  const session = useSession() as unknown as Session
  const t = useT()

  return (
    <div role="alert" className="mx-auto max-w-lg py-16">
      <Card className="px-6 py-8 text-center">
        <h1 className="text-title font-semibold">{t('error.page.title')}</h1>
        <p className="mt-2 text-body leading-relaxed text-haze">{t('error.page.body')}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="primary" onClick={() => window.location.reload()}>
            {t('error.page.reload')}
          </Button>
          <Link to={homeFor(session)}>
            <Button variant="secondary">{t('denied.home')}</Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}
