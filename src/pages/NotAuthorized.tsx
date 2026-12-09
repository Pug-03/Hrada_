import { useLocation } from 'react-router-dom'

import type { DeniedState } from '@/components/DeniedState'
import { ButtonLink } from '@/components/ui/Button'
import { NumericText } from '@/components/ui/NumericText'
import { useT } from '@/lib/i18n'
import { canOpen, denialReason, homeFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

/**
 * The supplementary screen from §11. An Employee who navigates straight to
 * /recruit lands here rather than seeing an empty page, and it says which
 * roles the screen is for and where they can go instead.
 */
export default function NotAuthorized() {
  const session = useSession() as unknown as Session
  const location = useLocation()
  const t = useT()
  const state = location.state as DeniedState | null

  // A role that may open the screen was refused this particular record on it.
  const recordRefused = state?.screen && canOpen(session, state.screen)
  const reason =
    state?.screen && !recordRefused ? denialReason(session, state.screen, t) : t('denied.generic')
  const message = recordRefused
    ? t(session.role === 'Manager' ? 'denied.otherTeam' : 'denied.otherPerson')
    : state?.suffixKey
      ? `${reason} ${t(state.suffixKey)}`
      : reason

  return (
    <div className="max-w-2xl py-12 sm:py-20">
      <h1 className="text-display leading-[1.2] font-semibold tracking-[-0.02em]">{t('denied.title')}</h1>
      <p className="mt-4 text-section leading-relaxed">{message}</p>
      <p className="mt-3 text-body text-haze">{t('denied.explain')}</p>
      <div className="mt-8 flex flex-wrap gap-2">
        <ButtonLink variant="primary" to={homeFor(session)} className="min-h-12 px-6 text-body">
          {t('denied.home')}
        </ButtonLink>
        <ButtonLink to="/register" className="min-h-12 px-6 text-body">
          {t('denied.pick')}
        </ButtonLink>
      </div>
      {state?.attempted ? (
        <p className="mt-8 text-small text-haze">
          <NumericText>{t('denied.attempted', { path: state.attempted })}</NumericText>
        </p>
      ) : null}
    </div>
  )
}
