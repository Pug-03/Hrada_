import { Fragment, useMemo, type CSSProperties } from 'react'

import { photoOf } from '@/data/avatars'
import { EMPLOYEES } from '@/data/employees'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { answer, suggestions } from '@/lib/assistant'
import { cn } from '@/lib/cn'
import { useI18n, useName } from '@/lib/i18n'
import type { Session } from '@/lib/permissions'
import { calcWorkforceHealth, skillLevelOf } from '@/lib/scoring'

import { initialOf, Portrait } from './ui/Avatar'
import { NumericText } from './ui/NumericText'

const NEAR = 0.5

/** Thai puts spaces only between phrases, so each phrase is kept whole when a heading wraps. */
export function Phrases({ text }: { text: string }) {
  return text.split(' ').map((phrase, i) => (
    <Fragment key={i}>
      {i ? ' ' : ''}
      <span className="inline-block">
        <NumericText>{phrase}</NumericText>
      </span>
    </Fragment>
  ))
}
const HR: Session = { role: 'HR', managerDepartment: null, employeeId: null }

/** A stable scatter for each face, so the gathering looks the same every visit. */
function scatter(i: number): CSSProperties {
  const a = Math.sin(i * 12.9898) * 43758.5453
  const b = Math.sin(i * 78.233) * 12543.1234
  const fx = (a - Math.floor(a)) * 2 - 1
  const fy = (b - Math.floor(b)) * 2 - 1
  return {
    '--gx': `${Math.round(fx * 220)}px`,
    '--gy': `${Math.round(fy * 140 - 60)}px`,
    '--gr': `${Math.round(fx * 40)}deg`,
  } as CSSProperties
}

/**
 * The skill map in miniature. As it scrolls into view the company's faces,
 * scattered at first, settle into the three groups the real screen uses.
 */
export function MapPreview({ onOpen }: { onOpen: (skill: SkillId) => void }) {
  const { t } = useI18n()
  const name = useName()

  // The skill whose three groups are the most even, so each one has faces in it.
  const shown = useMemo(() => {
    const health = calcWorkforceHealth(EMPLOYEES)
    const options = health.demand.map((d) => {
      const level = (e: Employee) => skillLevelOf(e, d.skillId)
      const having = EMPLOYEES.filter((e) => level(e) > 0).sort((a, b) => level(b) - level(a))
      const pass = having.filter((e) => level(e) >= d.requiredLevel)
      const near = having.filter((e) => level(e) < d.requiredLevel && level(e) >= d.requiredLevel - NEAR)
      const far = having.filter((e) => level(e) < d.requiredLevel - NEAR)
      return { skillId: d.skillId, needed: d.requiredLevel, pass, near, far, none: EMPLOYEES.length - having.length }
    })
    return options.sort(
      (a, b) =>
        Math.min(b.pass.length, b.near.length, b.far.length) - Math.min(a.pass.length, a.near.length, a.far.length),
    )[0]
  }, [])

  if (!shown) return null
  let index = 0
  const groups = [
    { key: 'pass', people: shown.pass },
    { key: 'near', people: shown.near },
    { key: 'far', people: shown.far },
  ] as const

  return (
    <section aria-labelledby="entry-map" className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="max-w-2xl">
          <h2 id="entry-map" className="font-display text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-[1.2] font-medium text-balance">
            <Phrases text={t('entry.map.title')} />
          </h2>
          <p className="mt-3 text-body text-haze">
            <NumericText>
              {t('entry.map.hint', { skill: skillName(shown.skillId), level: shown.needed.toFixed(1), none: shown.none })}
            </NumericText>
          </p>
        </div>
        <button
          onClick={() => onOpen(shown.skillId)}
          className="inline-flex min-h-12 items-center rounded-full bg-panel-raised px-6 text-body font-semibold transition-[background-color,scale] duration-150 hover:bg-line active:scale-[0.97]"
        >
          {t('entry.map.open')}
        </button>
      </div>

      <div className="ruled mt-8 grid [--rule-row:1.5rem] sm:grid-cols-3">
        {groups.map(({ key, people }) => (
          <div key={key} className="border-t border-line-strong pt-4">
            <p className="flex items-baseline justify-between gap-3">
              <span className={cn('text-body font-semibold', key === 'pass' && 'text-sky')}>
                {t(`map.group.${key}`)}
              </span>
              <span className="num text-[2.5rem] leading-none font-semibold tracking-[-0.02em]">{people.length}</span>
            </p>
            <p className="mt-1 text-micro text-haze">
              <NumericText>
                {t(`map.group.${key}Note`, {
                  level: shown.needed.toFixed(1),
                  near: (shown.needed - NEAR).toFixed(1),
                })}
              </NumericText>
            </p>
            <ul className="mt-5 flex flex-wrap gap-2 px-1">
              {people.map((e) => {
                const i = index++
                const photo = photoOf(e.id)
                return (
                  <li
                    key={e.id}
                    title={`${name(e)} · ${skillLevelOf(e, shown.skillId).toFixed(1)}`}
                    className="gather grid size-11 place-items-center overflow-hidden rounded-full bg-panel-raised text-small font-semibold"
                    style={scatter(i)}
                  >
                    {photo ? <Portrait src={photo} /> : initialOf(name(e))}
                    <span className="sr-only">
                      <NumericText>{`${name(e)}, ${skillLevelOf(e, shown.skillId).toFixed(1)}`}</NumericText>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Three things HR is asked every week, each answered here from the sample
 * company the way the built-in assistant answers them.
 */
export function Questions() {
  const { t, locale } = useI18n()
  const context = { session: HR, locale, t }
  // The first suggestion is "what first", which the overview already answers.
  const asked = suggestions(context).slice(1, 4)

  return (
    <section aria-labelledby="entry-questions" className="mx-auto max-w-6xl">
      <h2
        id="entry-questions"
        className="max-w-2xl font-display text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-[1.2] font-medium text-balance"
      >
        <Phrases text={t('entry.questions.title')} />
      </h2>
      <p className="mt-3 max-w-2xl text-body text-haze">{t('entry.questions.hint')}</p>
      <div className="ruled mt-8 grid [--rule-row:1.5rem] @3xl:grid-cols-3">
        {asked.map((question) => {
          const reply = answer(question, context)
          return (
            <article key={question} className="border-t border-line-strong pt-5">
              <h3 className="text-section leading-snug font-semibold">
                <NumericText>{question}</NumericText>
              </h3>
              <p className="mt-3 text-small leading-relaxed text-haze">
                <NumericText>{reply.text}</NumericText>
              </p>
              {reply.rows?.length ? (
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {reply.rows.slice(0, 3).map((row) => (
                    <li key={row.id} className="flex min-h-11 items-center gap-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-small font-semibold">
                          <NumericText>{row.label}</NumericText>
                        </span>
                        {row.note ? (
                          <span className={cn('block truncate text-micro', row.warn ? 'text-warn' : 'text-haze')}>
                            <NumericText>{row.note}</NumericText>
                          </span>
                        ) : null}
                      </span>
                      {row.value ? <span className="num text-body font-semibold">{row.value}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          )
        })}
      </div>
    </section>
  )
}
