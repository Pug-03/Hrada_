import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { NumericText } from '@/components/ui/NumericText'
import { useI18n, type TranslationKey } from '@/lib/i18n'
import { renderInsight } from '@/lib/i18n/insights'
import { generateInsights } from '@/lib/scoring'
import { enterAsGuest } from '@/store/demo'
import { useDecisions } from '@/store/decisions'
import { useResumes } from '@/store/resumes'

const STEPS: { title: TranslationKey; body: TranslationKey }[] = [
  { title: 'group.hiring', body: 'entry.step.hiring' },
  { title: 'group.teams', body: 'entry.step.teams' },
  { title: 'group.growth', body: 'entry.step.growth' },
  { title: 'nav.tracking', body: 'entry.step.tracking' },
]

/**
 * The first screen answers two things before anything is asked of the visitor:
 * what this does, and how to see it. One press goes in; registering is second.
 * Beside the headline sits a real answer from the sample company, so the
 * product shows itself instead of being described.
 */
export default function Entry() {
  const navigate = useNavigate()
  const { t, locale } = useI18n()
  const [asking, setAsking] = useState(false)
  const hasWork = useDecisions((s) => Object.keys(s.decisions).length > 0)
  const hasResumes = useResumes((s) => s.candidates.length > 0)
  const examples = useMemo(() => generateInsights().slice(0, 2), [])

  const go = () => {
    enterAsGuest()
    navigate('/dashboard')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="grid gap-8 overflow-hidden rounded-[2rem] bg-brand px-6 py-10 text-on-brand sm:px-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:px-14 lg:py-16">
        <div>
          <p className="text-small font-bold text-lime">HRADA</p>
          <h1 className="mt-4 text-[2.25rem] leading-[1.3] font-bold sm:text-[2.75rem] lg:text-[3.5rem]">
            {t('entry.title')}
          </h1>
          <p className="mt-5 max-w-xl text-body leading-relaxed text-brand-muted sm:text-[1.1875rem]">
            {t('entry.lede')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              onClick={() => (hasWork || hasResumes ? setAsking(true) : go())}
              className="inline-flex min-h-14 items-center gap-2 rounded-full bg-lime px-8 text-section font-bold text-on-lime transition-[filter,transform] duration-150 hover:brightness-105 active:translate-y-px"
            >
              {t('entry.try')}
              <ArrowRight size={22} aria-hidden />
            </button>
            <Link
              to="/register"
              className="inline-flex min-h-12 items-center rounded-full px-5 text-body font-semibold text-on-brand ring-1 ring-on-brand/40 ring-inset transition-colors duration-150 hover:bg-on-brand/10"
            >
              {t('entry.register')}
            </Link>
          </div>
          {asking ? (
            <div
              role="alertdialog"
              aria-label={t('reset.button')}
              className="mt-4 max-w-md rounded-2xl bg-panel p-4 text-text"
            >
              <p className="text-small">{t('entry.askClear')}</p>
              <div className="mt-3 flex justify-end gap-2">
                <Button autoFocus variant="ghost" onClick={() => setAsking(false)}>
                  {t('reset.cancel')}
                </Button>
                <Button variant="danger" onClick={go}>
                  {t('reset.confirm')}
                </Button>
              </div>
            </div>
          ) : null}
          <p className="mt-4 text-small text-brand-muted">
            <NumericText>{t('entry.tryNote')}</NumericText>
          </p>
        </div>

        <figure className="rounded-[1.5rem] bg-panel p-5 text-text sm:p-6" aria-labelledby="entry-example">
          <figcaption id="entry-example" className="text-small font-semibold text-haze">
            {t('entry.example')}
          </figcaption>
          <ul className="mt-4 space-y-3">
            {examples.map((insight) => {
              const rendered = renderInsight(insight, t, locale)
              return (
                <li key={insight.id} className="rounded-2xl bg-panel-raised px-4 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-micro font-semibold ${
                      insight.severity === 'critical' ? 'bg-critical/12 text-critical' : 'bg-warn/12 text-warn'
                    }`}
                  >
                    {t(`kind.${insight.kind}`)}
                  </span>
                  <p className="mt-2 text-body leading-snug font-semibold">
                    <NumericText>{rendered.title}</NumericText>
                  </p>
                </li>
              )
            })}
          </ul>
        </figure>
      </section>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="rounded-[1.25rem] bg-panel px-5 py-5">
            <span className="num text-[1.75rem] leading-none font-bold text-sky" aria-hidden>
              {i + 1}
            </span>
            <p className="mt-3 text-body font-bold">{t(title)}</p>
            <p className="mt-1 text-small leading-relaxed text-haze">{t(body)}</p>
          </li>
        ))}
      </ol>
      <p className="mx-auto max-w-2xl text-center text-micro leading-relaxed text-haze">{t('entry.honest')}</p>
    </div>
  )
}
