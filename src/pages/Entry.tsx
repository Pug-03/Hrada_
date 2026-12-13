import { ArrowRight } from 'lucide-react'
import { Fragment, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { MapPreview, Phrases, Questions } from '@/components/EntryStory'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { NumericText } from '@/components/ui/NumericText'
import { EMPLOYEES } from '@/data/employees'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { cn } from '@/lib/cn'
import { useI18n, useName, type TranslationKey } from '@/lib/i18n'
import { launchFrom } from '@/lib/launch'
import { enterAsGuest } from '@/store/demo'
import { useDecisions } from '@/store/decisions'
import { useResumes } from '@/store/resumes'

const STEPS: { title: TranslationKey; body: TranslationKey }[] = [
  { title: 'group.hiring', body: 'entry.step.hiring' },
  { title: 'group.teams', body: 'entry.step.teams' },
  { title: 'group.growth', body: 'entry.step.growth' },
  { title: 'nav.tracking', body: 'entry.step.tracking' },
]

/** Where each sample person sits around the headline. The last two wait for a wide screen. */
const PLACES: { id: string; style: CSSProperties; className?: string }[] = [
  { id: 'emp-02', style: { left: '0%', top: '6%', rotate: '-5deg' } },
  { id: 'emp-01', style: { right: '1%', top: '3%', rotate: '4deg' } },
  { id: 'emp-09', style: { left: '3%', bottom: '8%', rotate: '3deg' } },
  { id: 'emp-11', style: { right: '0%', bottom: '10%', rotate: '-4deg' } },
  { id: 'emp-07', style: { left: '-5%', top: '41%', rotate: '2deg' }, className: 'max-xl:hidden' },
  { id: 'emp-10', style: { right: '-5%', top: '43%', rotate: '-2deg' }, className: 'max-xl:hidden' },
]

/**
 * What this does, and one press to see it. Around the headline stand people
 * from the sample company with the skill each is best at, because knowing that
 * is the whole product.
 */
export default function Entry() {
  const navigate = useNavigate()
  const { t, locale } = useI18n()
  const [asking, setAsking] = useState(false)
  const pageRef = useRef<HTMLDivElement>(null)
  const hasWork = useDecisions((s) => Object.keys(s.decisions).length > 0)
  const hasResumes = useResumes((s) => s.candidates.length > 0)
  const people = PLACES.flatMap((place) => {
    const person = EMPLOYEES.find((e) => e.id === place.id)
    return person ? [{ ...place, person }] : []
  })

  const go = (to = '/dashboard') => {
    enterAsGuest()
    navigate(to)
  }
  const tryIt = (button: HTMLElement, to?: string) =>
    hasWork || hasResumes ? setAsking(true) : launchFrom(button, pageRef.current, () => go(to))

  return (
    <div ref={pageRef} className="space-y-20 pb-8 sm:space-y-28">
      <section className="relative mx-auto flex min-h-[min(44rem,calc(100dvh-6rem))] max-w-6xl flex-col items-center justify-center py-12 text-center">
        <div aria-hidden className="max-lg:hidden">
          {people.map(({ person, style, className }, i) => (
            <PersonCard
              key={person.id}
              person={person}
              className={`absolute ${className ?? ''}`}
              style={{
                ...style,
                // Arrives, then drifts on its own beat so the cards never move in step.
                animation: `rise 700ms var(--ease-out) ${120 + i * 70}ms both, drift ${5.5 + (i % 3) * 0.9}s ease-in-out ${-i * 1.3}s infinite alternate`,
              }}
            />
          ))}
        </div>

        <h1
          className={cn(
            'relative font-medium tracking-[-0.015em] text-balance',
            // English lines are longer, and must stay clear of the cards beside them.
            locale === 'th'
              ? 'max-w-3xl text-[clamp(2.375rem,1.4rem+4.2vw,4.5rem)]'
              : 'max-w-xl text-[clamp(2.25rem,1.5rem+2.6vw,3.5rem)]',
            // After the size, which would otherwise replace it.
            'leading-[1.18]',
          )}
        >
          {locale === 'th'
            ? // Thai has spaces only between phrases, so each phrase stays whole.
              t('entry.title')
                .split(' ')
                .map((phrase, i) => (
                  <Fragment key={phrase}>
                    {i ? ' ' : ''}
                    <span className="inline-block">{emphasise(phrase)}</span>
                  </Fragment>
                ))
            : emphasise(t('entry.title'))}
        </h1>
        <p className="relative mt-6 max-w-xl text-body text-haze sm:text-[1.1875rem]">{t('entry.lede')}</p>
        <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={(e) => tryIt(e.currentTarget)}
            className="group inline-flex min-h-14 items-center gap-3 rounded-full border-2 border-text bg-brand px-8 text-section font-semibold text-on-brand transition-[background-color,scale] duration-150 hover:bg-brand-raised active:scale-[0.97] dark:bg-signal dark:text-on-signal dark:hover:bg-accent"
          >
            {t('entry.try')}
            <ArrowRight
              size={22}
              aria-hidden
              className="transition-[translate] duration-200 ease-out group-hover:translate-x-1"
            />
          </button>
          <Link
            to="/register"
            onClick={(e) => {
              // A new tab or window is the browser's job.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
              e.preventDefault()
              launchFrom(e.currentTarget, pageRef.current, () => navigate('/register'))
            }}
            className="inline-flex min-h-14 items-center rounded-full border-2 border-text bg-panel px-7 text-body font-semibold transition-[background-color,scale] duration-150 hover:bg-panel-raised active:scale-[0.97]"
          >
            {t('entry.register')}
          </Link>
        </div>
        <p className="relative mt-5 text-small text-haze">
          <NumericText>{t('entry.tryNote')}</NumericText>
        </p>

        <div aria-hidden className="mt-10 grid w-full max-w-md gap-3 min-[350px]:grid-cols-2 lg:hidden">
          {people.slice(0, 4).map(({ person }) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      </section>

      <MapPreview onOpen={(skill: SkillId) => go(`/dashboard?skill=${skill}`)} />

      <Questions />

      <section className="mx-auto max-w-6xl">
        <ul className="ruled grid sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, body }) => (
            <li key={title} className="border-t-2 border-text pt-4">
              <h2 className="text-section font-semibold">{t(title)}</h2>
              <p className="mt-2 text-body text-haze">{t(body)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-24 flex flex-col items-center gap-6 border-t border-line-strong pt-16 text-center">
          <h2 className="font-display text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-[1.2] font-medium">
            <Phrases text={t('entry.cta.title')} />
          </h2>
          <button
            onClick={(e) => tryIt(e.currentTarget)}
            className="group inline-flex min-h-14 items-center gap-3 rounded-full border-2 border-text bg-brand px-8 text-section font-semibold text-on-brand transition-[background-color,scale] duration-150 hover:bg-brand-raised active:scale-[0.97] dark:bg-signal dark:text-on-signal dark:hover:bg-accent"
          >
            {t('entry.cta.button')}
            <ArrowRight
              size={22}
              aria-hidden
              className="transition-[translate] duration-200 ease-out group-hover:translate-x-1"
            />
          </button>
        </div>
        <p className="mx-auto mt-16 max-w-2xl text-center text-small text-haze">{t('entry.honest')}</p>
      </section>

      <Dialog open={asking} onClose={() => setAsking(false)} label={t('entry.try')} className="ask-box">
        <div className="p-6">
          <p className="text-body">{t('entry.askClear')}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button autoFocus variant="ghost" onClick={() => setAsking(false)}>
              {t('reset.cancel')}
            </Button>
            <Button variant="danger" onClick={() => go()}>
              {t('reset.confirm')}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

function PersonCard({ person, className = '', style }: { person: Employee; className?: string; style?: CSSProperties }) {
  const name = useName()
  const best = [...person.skills].sort((a, b) => b.level - a.level)[0]
  return (
    <div className={`w-full rounded-card bg-panel p-4 text-left shadow-float transition-[scale,box-shadow] duration-300 ease-(--ease-out) hover:scale-[1.04] lg:w-52 ${className}`} style={style}>
      <div className="flex items-center gap-3">
        <Avatar person={person} />
        <div className="min-w-0">
          <p className="truncate text-small font-semibold">{name(person)}</p>
          <p className="truncate text-micro text-haze">{person.title}</p>
        </div>
      </div>
      <p className="mt-4 flex items-end justify-between gap-2">
        <span className="text-small leading-tight font-semibold">{skillName(best.skillId)}</span>
        <span className="num text-title leading-none font-semibold text-sky">{best.level.toFixed(1)}</span>
      </p>
    </div>
  )
}

/** Words between asterisks in a headline are the ones that carry it. */
function emphasise(text: string) {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}
