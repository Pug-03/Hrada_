import { ArrowRight, ChevronDown } from 'lucide-react'
import { Fragment, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Finale, MapPreview, Phrases, Questions } from '@/components/EntryStory'
import { Orbit } from '@/components/Orbit'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EMPLOYEES } from '@/data/employees'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { cn } from '@/lib/cn'
import { translate, useI18n, useName, type Locale, type TranslationKey } from '@/lib/i18n'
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

/** Where each sample person sits around the headline on a mid-size screen, and the order they travel in on a wide one. */
const PLACES: { id: string; style: CSSProperties }[] = [
  { id: 'emp-02', style: { left: '0%', top: '6%', rotate: '-5deg' } },
  { id: 'emp-01', style: { right: '1%', top: '3%', rotate: '4deg' } },
  { id: 'emp-09', style: { left: '3%', bottom: '8%', rotate: '3deg' } },
  { id: 'emp-11', style: { right: '0%', bottom: '10%', rotate: '-4deg' } },
  { id: 'emp-07', style: { left: '-5%', top: '41%', rotate: '2deg' } },
  { id: 'emp-10', style: { right: '-5%', top: '43%', rotate: '-2deg' } },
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
      <section className="relative mx-auto flex min-h-[min(44rem,calc(100dvh-6rem))] max-w-6xl flex-col items-center justify-center py-12 text-center max-lg:min-h-[calc(100svh-5rem)] max-lg:py-28 xl:min-h-[min(50rem,calc(100dvh-4.5rem))]">
        {/* On a wide screen the people travel slowly round the headline. */}
        <div className="max-xl:hidden">
          <Orbit>
            {people.map(({ person, style }, i) => (
              <PersonCard
                key={person.id}
                person={person}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ rotate: style.rotate, animation: `rise 700ms var(--ease-out) ${120 + i * 70}ms both` }}
              />
            ))}
          </Orbit>
        </div>
        {/* On a phone or tablet, smaller cards travel round it too, dimming as they pass behind the text.
            Four, so they never bunch up where the track turns across the top and bottom. */}
        <div className="lg:hidden">
          <Orbit lap={70_000} fade={0.82}>
            {people.slice(0, 4).map(({ person }, i) => (
              <MiniCard key={person.id} person={person} index={i} />
            ))}
          </Orbit>
        </div>
        {/* In between, four stand at the corners and drift. */}
        <div aria-hidden className="max-lg:hidden xl:hidden">
          {people.slice(0, 4).map(({ person, style }, i) => (
            <PersonCard
              key={person.id}
              person={person}
              className="absolute"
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
            locale === 'th' ? 'max-w-3xl' : 'max-w-xl',
          )}
        >
          <Steady render={(l) => headline(l)} />
        </h1>
        <p className="relative mt-6 max-w-xl text-body text-haze sm:text-[1.1875rem]">
          <Steady render={(l) => translate(l, 'entry.lede')} />
        </p>
        <div className="relative mt-9 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={(e) => tryIt(e.currentTarget)}
            className="group inline-flex min-h-14 items-center gap-3 rounded-full border-2 border-text bg-brand px-8 text-section max-sm:px-6 font-semibold text-on-brand transition-[background-color,scale] duration-150 hover:bg-brand-raised active:scale-[0.97] dark:bg-signal dark:text-on-signal dark:hover:bg-accent"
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
            className="inline-flex min-h-14 items-center rounded-full border-2 border-text bg-panel px-7 text-body font-semibold max-sm:px-5 transition-[background-color,scale] duration-150 hover:bg-panel-raised active:scale-[0.97]"
          >
            {t('entry.register')}
          </Link>
        </div>
        <p className="relative mt-5 text-small text-haze">
          {/* Thai joins with no-break spaces what must stay on one line. */}
          <Steady render={(l) => <Phrases text={translate(l, 'entry.tryNote')} />} />
        </p>
        {/* A phone shows nothing of what's below, so say that there is more. */}
        <button
          type="button"
          onClick={() =>
            document.getElementById('entry-map')?.closest('section')?.scrollIntoView({
              behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            })
          }
          className="scroll-hint relative mt-10 flex min-h-11 flex-col items-center gap-1 rounded-full px-4 text-micro font-semibold text-haze transition-colors hover:text-text lg:hidden"
        >
          {t('entry.scroll')}
          <ChevronDown size={22} aria-hidden className="scroll-hint-arrow" />
        </button>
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
      </section>

      <div>
        <Finale onStart={tryIt} />
        <p className="mx-auto mt-10 max-w-2xl text-center text-small text-haze">{t('entry.honest')}</p>
      </div>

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

/** A sample person's best skill, small enough to travel round a phone screen. */
function MiniCard({ person, index }: { person: Employee; index: number }) {
  const best = [...person.skills].sort((a, b) => b.level - a.level)[0]
  return (
    <div
      className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full bg-panel py-1.5 pr-4 pl-1.5 whitespace-nowrap shadow-float"
      style={{ animation: `rise 700ms var(--ease-out) ${300 + index * 80}ms both` }}
    >
      <Avatar person={person} size="sm" />
      <span className="text-micro leading-tight font-semibold">{skillName(best.skillId)}</span>
      <span className="num text-body leading-none font-semibold text-sky">{best.level.toFixed(1)}</span>
    </div>
  )
}

/**
 * The headline in either language, each at its own size, so the unseen copy
 * that holds the room is measured at the size it would really be.
 */
function headline(locale: Locale) {
  const text = translate(locale, 'entry.title')
  if (locale !== 'th')
    return (
      <span className="block text-[clamp(2.25rem,1.5rem+2.6vw,3.5rem)] leading-[1.18] max-sm:text-[clamp(2.875rem,1.6rem+5.6vw,3.5rem)] max-sm:leading-[1.12]">
        {emphasise(text)}
      </span>
    )
  // Thai has spaces only between phrases, so each phrase stays whole. On a
  // phone the first one also breaks before its emphasis, giving four short
  // lines set as large as the narrowest screen allows.
  return (
    <span className="block text-[clamp(2.375rem,1.4rem+4.2vw,4.5rem)] leading-[1.18] max-sm:text-[min(3.25rem,13vw)] max-sm:leading-[1.14]">
      {text.split(' ').map((phrase, i) => {
        const [lead, ...rest] = emphasise(phrase)
        return (
          <Fragment key={phrase}>
            {i ? ' ' : ''}
            <span className="inline-block">
              {i ? emphasise(phrase) : (
                <>
                  {lead}
                  <span className="max-sm:block">{rest}</span>
                </>
              )}
            </span>
          </Fragment>
        )
      })}
    </span>
  )
}

/**
 * Text that takes the room of whichever language needs more, so on a phone
 * switching language moves nothing: the other language is laid out unseen in
 * the same place.
 */
function Steady({ render }: { render: (locale: Locale) => ReactNode }) {
  const { locale } = useI18n()
  const other: Locale = locale === 'th' ? 'en' : 'th'
  return (
    <span className="grid">
      <span className="col-start-1 row-start-1 self-center">{render(locale)}</span>
      <span aria-hidden lang={other} className="invisible col-start-1 row-start-1 sm:hidden">
        {render(other)}
      </span>
    </span>
  )
}

/** Words between asterisks in a headline are the ones that carry it. */
function emphasise(text: string) {
  return text.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
}
