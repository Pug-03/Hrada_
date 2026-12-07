import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { useT, type TranslationKey } from '@/lib/i18n'
import { GUIDE_STEPS, useGuide } from '@/store/guide'

import { Button } from './ui/Button'

const COPY: { title: TranslationKey; body: TranslationKey }[] = [
  { title: 'guide.1.title', body: 'guide.1.body' },
  { title: 'guide.2.title', body: 'guide.2.body' },
  { title: 'guide.3.title', body: 'guide.3.body' },
  { title: 'guide.4.title', body: 'guide.4.body' },
  { title: 'guide.5.title', body: 'guide.5.body' },
]

/**
 * A short tour that moves the visitor through five screens. It is a card in the
 * corner, not a modal: what it describes stays usable behind it.
 */
export function Guide() {
  const { step, next, close } = useGuide()
  const navigate = useNavigate()
  const t = useT()

  useEffect(() => {
    if (step !== null) navigate(GUIDE_STEPS[step])
    // Only a step change moves the visitor; they may wander and come back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  useEffect(() => {
    if (step === null) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, close])

  if (step === null) return null
  const last = step === GUIDE_STEPS.length - 1

  return (
    <section
      aria-label={t('guide.label')}
      className="fixed inset-x-3 bottom-20 z-30 rounded-xl border-2 border-signal bg-panel p-4 shadow-xl shadow-black/20 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96"
    >
      <p className="num text-micro text-haze">
        {step + 1} / {GUIDE_STEPS.length}
      </p>
      <div aria-live="polite">
        <h2 className="mt-1 text-body font-semibold">{t(COPY[step].title)}</h2>
        <p className="mt-1 text-small leading-relaxed text-haze">{t(COPY[step].body)}</p>
      </div>
      <div className="mt-3 flex justify-between gap-2">
        <Button variant="ghost" onClick={close}>
          {t('guide.skip')}
        </Button>
        <Button variant="primary" onClick={next}>
          {t(last ? 'guide.finish' : 'guide.next')}
        </Button>
      </div>
    </section>
  )
}
