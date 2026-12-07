import { Compass, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useT } from '@/lib/i18n'
import { resetDemo } from '@/store/demo'
import { useGuide } from '@/store/guide'
import { useSession } from '@/store/session'

import { Button } from './ui/Button'

const control =
  'flex h-9 min-w-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-panel px-2 text-small text-haze transition-colors duration-150 hover:text-text pointer-coarse:h-11 pointer-coarse:min-w-11'

/** For the booth: replay the tour, or clear the screen for the next visitor. */
export function DemoControls() {
  const [asking, setAsking] = useState(false)
  const isGuest = useSession((s) => s.isGuest)
  const start = useGuide((s) => s.start)
  const navigate = useNavigate()
  const t = useT()

  return (
    <div className="relative flex gap-2">
      {isGuest ? (
        <button className={control} onClick={start} aria-label={t('guide.show')}>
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
            <Button variant="ghost" onClick={() => setAsking(false)}>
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
