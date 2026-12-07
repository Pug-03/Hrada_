import { ArrowRight, GraduationCap, LineChart, UserPlus, UsersRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { EntryBackdrop } from '@/components/EntryBackdrop'
import { NumericText } from '@/components/ui/NumericText'
import { useT, type TranslationKey } from '@/lib/i18n'
import { enterAsGuest } from '@/store/demo'

const STEPS: { icon: typeof UserPlus; title: TranslationKey; body: TranslationKey }[] = [
  { icon: UserPlus, title: 'group.hiring', body: 'entry.step.hiring' },
  { icon: UsersRound, title: 'group.teams', body: 'entry.step.teams' },
  { icon: GraduationCap, title: 'group.growth', body: 'entry.step.growth' },
  { icon: LineChart, title: 'nav.tracking', body: 'entry.step.tracking' },
]

/**
 * The first screen answers two things before anything is asked of the visitor:
 * what this does, and how to see it. One press goes in; registering is second.
 */
export default function Entry() {
  const navigate = useNavigate()
  const t = useT()

  return (
    <div className="relative isolate mx-auto max-w-4xl py-4 text-center sm:py-10">
      <EntryBackdrop />
      <p className="text-small font-semibold text-sky">HRADA</p>
      <h1 className="mx-auto mt-3 max-w-2xl text-title leading-tight font-semibold tracking-tight text-balance sm:text-display">
        {t('entry.title')}
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-body leading-relaxed text-haze">{t('entry.lede')}</p>

      <div className="mt-7 flex flex-col items-center gap-3">
        <button
          onClick={() => {
            enterAsGuest()
            navigate('/dashboard')
          }}
          className="inline-flex min-h-14 items-center gap-2 rounded-xl bg-signal px-8 text-section font-semibold text-on-signal transition-[filter,transform] duration-150 hover:brightness-110 active:translate-y-px"
        >
          {t('entry.try')}
          <ArrowRight size={20} aria-hidden />
        </button>
        <p className="text-small text-haze">
          <NumericText>{t('entry.tryNote')}</NumericText>
        </p>
        <Link to="/register" className="inline-flex min-h-11 items-center px-4 text-body text-sky underline underline-offset-4">
          {t('entry.register')}
        </Link>
      </div>

      <ul className="mt-8 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="rounded-xl border border-line bg-panel p-4">
            <Icon size={20} className="text-sky" aria-hidden />
            <p className="mt-2 text-body font-semibold">{t(title)}</p>
            <p className="mt-1 text-small leading-relaxed text-haze">{t(body)}</p>
          </li>
        ))}
      </ul>
      <p className="mx-auto mt-6 max-w-xl text-micro leading-relaxed text-haze">{t('entry.honest')}</p>
    </div>
  )
}
