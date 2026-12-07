import { Compass, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useT } from '@/lib/i18n'
import { resetDemo } from '@/store/demo'
import { GUIDE_STEPS, useGuide } from '@/store/guide'
import { useSession } from '@/store/session'

import { Button } from './ui/Button'

const control =
  'flex h-9 min-w-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-panel px-2 text-small text-haze transition-colors duration-150 hover:text-text pointer-coarse:h-11 pointer-coarse:min-w-11'

/** For the booth: replay the tour, or clear the screen for the next visitor. */
export function DemoControls() {
  const [asking, setAsking] = useState(false)
  // The tour visits screens only HR can open.
  const canTour = useSession((s) => s.isGuest && s.role === 'HR')
  const start = useGuide((s) => s.start)
  const navigate = useNavigate()
  const t = useT()

  useEffect(() => {
    if (!asking) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAsking(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [asking])

  return (
    <div className="relative flex gap-2">
      {canTour ? (
        <button
          className={control}
          onClick={() => {
            start()
            navigate(GUIDE_STEPS[0])
          }}
          aria-label={t('guide.show')}
        >
          <Compass size={16} aria-hidden />
          <span className="max-md:sr-only">{t('guide.show')}</span>
        </button>
      ) : null}
      <button
        className={control}
        onClick={() => setAsking((a) => !a)}
        aria-expanded={asking}
        aria-label={t('reset.button')}
      >
        <RotateCcw size={16} aria-hidden />
        <span className="max-md:sr-only">{t('reset.button')}</span>
      </button>
      {asking ? (
        <div
          role="alertdialog"
          aria-label={t('reset.button')}
          className="absolute top-full right-0 z-40 mt-2 w-64 rounded-xl border border-line bg-panel p-3 shadow-xl shadow-black/20 max-sm:fixed max-sm:inset-x-3 max-sm:top-28 max-sm:w-auto"
        >
          <p className="text-small leading-relaxed">{t('reset.ask')}</p>
          <div className="mt-3 flex justify-end gap-2">
            <Button autoFocus variant="ghost" onClick={() => setAsking(false)}>
              {t('reset.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setAsking(false)
                navigate('/')
                resetDemo()
              }}
            >
              {t('reset.confirm')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
