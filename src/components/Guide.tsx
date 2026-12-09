import { use, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useT, type TranslationKey } from '@/lib/i18n'
import { NavigationKind } from '@/lib/navigation'
import { GUIDE_STEPS, useGuide } from '@/store/guide'

import { Button } from './ui/Button'

const COPY: { title: TranslationKey; body: TranslationKey }[] = [
  { title: 'guide.1.title', body: 'guide.1.body' },
  { title: 'guide.2.title', body: 'guide.2.body' },
  { title: 'guide.3.title', body: 'guide.3.body' },
  { title: 'guide.4.title', body: 'guide.4.body' },
  { title: 'guide.5.title', body: 'guide.5.body' },
  { title: 'guide.6.title', body: 'guide.6.body' },
]

/**
 * A short tour that moves the visitor through six screens. It is a card in the
 * corner, not a modal: what it describes stays usable behind it.
 */
export function Guide() {
  const { step, next, close } = useGuide()
  const navigate = useNavigate()
  const t = useT()
  const nextButton = useRef<HTMLButtonElement>(null)

  // The browser's back and forward buttons move the tour with them.
  const { pathname } = useLocation()
  const byHistory = use(NavigationKind) === 'POP'
  useEffect(() => {
    if (!byHistory || useGuide.getState().step === null) return
    const at = GUIDE_STEPS.findIndex((to) => to.split('?')[0] === pathname)
    if (at >= 0) useGuide.setState({ step: at })
  }, [pathname, byHistory])

  // Each screen remounts this card; keep a keyboard user on it.
  useEffect(() => {
    if (step !== null && document.activeElement === document.body) {
      nextButton.current?.focus({ preventScroll: true })
    }
  }, [step])

  // Bring what the step talks about into view, once its screen has drawn it.
  useEffect(() => {
    // The first step is about the headline, which is already in view.
    if (!step) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let tries = 0
    const timer = window.setInterval(() => {
      const target = document.querySelector(`[data-guide="${step + 1}"]`)
      if (target) target.scrollIntoView?.({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
      if (target || ++tries > 20) window.clearInterval(timer)
    }, 150)
    return () => window.clearInterval(timer)
  }, [step])

  useEffect(() => {
    if (step === null) return
    // Escape belongs to an open panel first.
    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && !document.querySelector('dialog[open]') && close()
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
      className="fixed inset-x-2 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-30 rounded-card bg-panel px-4 py-3 shadow-float sm:p-5 transition-[opacity,translate] duration-300 ease-(--ease-out) starting:translate-y-3 starting:opacity-0 md:inset-x-auto md:bottom-5 md:left-29 md:w-92"
    >
      <p className="num float-right text-micro text-haze">
        {step + 1} / {GUIDE_STEPS.length}
      </p>
      <div aria-live="polite">
        {/* Keyed by step so each new step fades in rather than swapping in place. */}
        <div key={step} className="animate-[page-in_240ms_var(--ease-out)]">
          <h2 className="text-body leading-snug font-semibold">{t(COPY[step].title)}</h2>
          <p className="mt-1 text-small leading-snug text-haze sm:leading-relaxed">{t(COPY[step].body)}</p>
        </div>
      </div>
      <div className="mt-2 flex justify-between gap-2">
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
