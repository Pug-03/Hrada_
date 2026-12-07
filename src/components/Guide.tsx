import { useEffect, useRef } from 'react'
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
  const nextButton = useRef<HTMLButtonElement>(null)

  // Each screen remounts this card; keep a keyboard user on it.
  useEffect(() => {
    if (step !== null && document.activeElement === document.body) {
      nextButton.current?.focus({ preventScroll: true })
    }
  }, [step])

  // Bring what the step talks about into view, once its screen has drawn it.
  useEffect(() => {
    if (step === null) return
    let tries = 0
    const timer = window.setInterval(() => {
      const target = document.querySelector(`[data-guide="${step + 1}"]`)
      if (target) target.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
      if (target || ++tries > 20) window.clearInterval(timer)
    }, 150)
    return () => window.clearInterval(timer)
  }, [step])

  useEffect(() => {
    if (step === null) return
    // Escape belongs to an open panel first.
    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && !document.querySelector('[role="dialog"]') && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, close])

  // Navigating only from the button leaves the visitor free to wander.
  const advance = () => {
    const following = GUIDE_STEPS[(step ?? 0) + 1]
    next()
    if (following) navigate(following)
  }

  if (step === null) return null
  const last = step === GUIDE_STEPS.length - 1

  return (
    <section
      aria-label={t('guide.label')}
      className="fixed inset-x-3 bottom-20 z-30 rounded-[1.25rem] border-2 border-signal bg-panel p-3 shadow-xl sm:p-4 shadow-black/20 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-96 lg:right-auto lg:bottom-3 lg:left-2 lg:w-56 lg:p-3"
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
        <Button ref={nextButton} variant="primary" onClick={advance}>
          {t(last ? 'guide.finish' : 'guide.next')}
        </Button>
      </div>
    </section>
  )
}
