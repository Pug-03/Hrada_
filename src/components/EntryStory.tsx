import { ArrowRight, Pause, Play } from 'lucide-react'
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { photoOf } from '@/data/avatars'
import { EMPLOYEES } from '@/data/employees'
import { JOBS } from '@/data/jobs'
import { ROLES } from '@/data/roles'
import { skillName } from '@/data/skills'
import type { Employee, SkillId, SkillRequirement } from '@/data/types'
import { answer, suggestions } from '@/lib/assistant'
import { cn } from '@/lib/cn'
import { useI18n, useName } from '@/lib/i18n'
import type { Session } from '@/lib/permissions'
import { calcWorkforceHealth, skillLevelOf } from '@/lib/scoring'
import { DEPARTMENT_ORDER } from '@/lib/theme'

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

/** How ready a person is before the finale counts them as a fit. */
const READY = 0.8

type Ask = { id: string; kind: 'job' | 'role'; title: string; req: SkillRequirement[] }

/** Open jobs to fill, and next roles to grow people into, taken in turn. */
const ASKS: Ask[] = (
  [
    ['job', 'job-senior-data-analyst'],
    ['role', 'hr-director'],
    ['job', 'job-content-marketing-lead'],
    ['role', 'tech-lead'],
    ['job', 'job-sales-executive'],
  ] as const
).flatMap(([kind, id]) => {
  const found = kind === 'job' ? JOBS.find((j) => j.id === id) : ROLES.find((r) => r.id === id)
  return found ? [{ id, kind, title: found.title, req: found.requiredSkills }] : []
})

/** The share of what a role asks for that this person already has, 0 to 1. */
function fitOf(person: Employee, req: SkillRequirement[]) {
  const need = req.reduce((sum, r) => sum + r.level, 0)
  return need ? req.reduce((sum, r) => sum + Math.min(skillLevelOf(person, r.skillId), r.level), 0) / need : 0
}

type Placed = { person: Employee; fit: number; a: number; r: number; x: number; y: number }

/**
 * Everyone round the role: the closer they sit, the more of it they already
 * have. Each department keeps its own slice of the circle.
 */
function arrange(width: number, req: SkillRequirement[]) {
  const wide = width >= 520
  // Room outside the rim for the department names, which reach out sideways at Sales and Data.
  const R = Math.min(width / 2 - (wide ? 56 : 46), 250)
  const size = wide ? 34 : 22
  const core = wide ? 54 : 36
  const c = width / 2
  const radius = (fit: number) => {
    const near = core + size / 2 + 8
    const far = R - size / 2 - 2
    return near + ((1 - Math.max(0.2, Math.min(1, fit))) / 0.8) * (far - near)
  }
  const faces: Placed[] = DEPARTMENT_ORDER.flatMap((dept, i) => {
    const mine = EMPLOYEES.filter((e) => e.department === dept)
    return mine.map((person, k) => {
      const fit = fitOf(person, req)
      const a = ((-120 + i * 72 + (k + 0.5) * (60 / mine.length)) * Math.PI) / 180
      // Nobody is left out: the least ready share a loose band near the rim.
      const r = fit < 0.2 ? radius(0.2) - (k % 2) * size * 0.95 : radius(fit)
      return { person, fit, a, r, x: c + r * Math.cos(a), y: c + r * Math.sin(a) }
    })
  })
  // Nudged apart only round the circle, so distance from the middle still reads as fit.
  for (let pass = 0; pass < 80; pass++)
    for (let i = 0; i < faces.length; i++)
      for (let j = i + 1; j < faces.length; j++) {
        const p = faces[i]
        const q = faces[j]
        const gap = Math.hypot(q.x - p.x, q.y - p.y)
        if (gap >= size + 3 || gap < 0.01) continue
        const push = (size + 3 - gap) / 2
        const side = Math.sign(Math.sin(q.a - p.a)) || 1
        p.a -= (push / p.r) * side
        q.a += (push / q.r) * side
        p.r -= push * 0.1
        q.r += push * 0.1
        for (const o of [p, q]) {
          o.x = c + o.r * Math.cos(o.a)
          o.y = c + o.r * Math.sin(o.a)
        }
      }
  const top = [...faces].sort((p, q) => q.fit - p.fit).slice(0, 3)
  return { wide, R, size, core, c, faces, top, rings: [0.4, 0.6, READY].map((fit) => ({ fit, r: radius(fit) })) }
}

const percent = (fit: number) => `${Math.round(fit * 100)}%`

/**
 * The page's last word: the whole company round one role at a time, each
 * face as close to it as the skills they already have. The three closest are
 * drawn to it. It moves on by itself, and pauses on a pointer, out of view,
 * with reduced motion, or by its own button.
 */
export function Finale({ onStart }: { onStart: (button: HTMLButtonElement) => void }) {
  const { t } = useI18n()
  const name = useName()
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [held, setHeld] = useState(false)
  const [seen, setSeen] = useState(false)
  const [calm, setCalm] = useState(false)
  const [arrived, setArrived] = useState(false)
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLElement>(null)
  const disc = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setCalm(reduce.matches)
    sync()
    reduce.addEventListener('change', sync)
    // Without an observer (an old browser, a test), treat it as always in view.
    const watch =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.25 })
    if (watch && box.current) watch.observe(box.current)
    else setSeen(true)
    const size =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    if (size && disc.current) size.observe(disc.current)
    return () => {
      reduce.removeEventListener('change', sync)
      watch?.disconnect()
      size?.disconnect()
    }
  }, [])

  // Everyone waits out past the rim until the circle is first seen, then gathers in.
  useEffect(() => {
    if (arrived || !width || !(seen || calm)) return
    const frame = requestAnimationFrame(() => setArrived(true))
    return () => cancelAnimationFrame(frame)
  }, [arrived, width, seen, calm])

  const running = playing && !held && seen && !calm && ASKS.length > 1
  useEffect(() => {
    if (!running) return
    const next = window.setTimeout(() => setAt((i) => (i + 1) % ASKS.length), 4200)
    return () => window.clearTimeout(next)
  }, [running, at])

  const ask = ASKS[at]
  const shape = useMemo(() => (ask && width ? arrange(width, ask.req) : null), [ask, width])
  if (!ask) return null
  const ready = shape?.faces.filter((o) => o.fit >= READY) ?? []
  const depts = new Set(ready.map((o) => o.person.department)).size
  const top = shape?.top ?? []

  return (
    <section
      ref={box}
      aria-labelledby="entry-finale"
      className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-brand px-4 py-14 text-on-brand sm:px-12 sm:py-16"
    >
      <div className="flex flex-col items-center gap-6 text-center">
        <h2
          id="entry-finale"
          className="font-display text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] leading-[1.2] font-medium text-balance"
        >
          <Phrases text={t('entry.cta.title')} />
        </h2>
        <button
          onClick={(e) => onStart(e.currentTarget)}
          className="group inline-flex min-h-14 items-center gap-3 rounded-full border-2 border-on-brand bg-accent px-8 text-section font-semibold text-on-accent transition-[background-color,scale] duration-150 hover:bg-on-brand active:scale-[0.97] max-sm:px-6"
        >
          {t('entry.cta.button')}
          <ArrowRight
            size={22}
            aria-hidden
            className="transition-[translate] duration-200 ease-out group-hover:translate-x-1"
          />
        </button>
      </div>

      <div
        role="group"
        aria-label={t('entry.finale.pick')}
        className="chip-slide -mx-4 mt-14 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0"
      >
        {ASKS.map((a, i) => (
          <button
            key={a.id}
            aria-pressed={i === at}
            onClick={(e) => {
              setAt(i)
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' })
            }}
            className={cn(
              'min-h-11 shrink-0 rounded-full border-[1.5px] border-on-brand/60 px-5 text-small font-semibold transition-[background-color,color,scale] duration-150 active:scale-[0.97]',
              i === at ? 'bg-accent text-on-accent' : 'bg-brand-raised text-on-brand hover:bg-dot',
            )}
          >
            {a.title}
          </button>
        ))}
      </div>

      <div
        className="mt-8 grid items-center gap-6 lg:grid-cols-[13rem_minmax(0,34rem)_13rem] lg:justify-center lg:gap-10"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
      >
        <div key={`role-${ask.id}`} className="swap-in text-center lg:text-start">
          <p className="text-micro font-semibold tracking-[0.08em] text-brand-muted uppercase">
            {t(ask.kind === 'job' ? 'entry.finale.job' : 'entry.finale.role')}
          </p>
          <h3 className="mt-1 font-display text-[1.5rem] leading-tight font-medium lg:text-[1.75rem]">{ask.title}</h3>
          <ul className="mt-4 grid gap-2 text-small max-lg:hidden">
            {ask.req.map((r) => (
              <li key={r.skillId} className="flex justify-between gap-3 border-t border-on-brand/20 pt-2">
                <span>{skillName(r.skillId)}</span>
                <span className="num text-accent">{r.level.toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          ref={disc}
          aria-hidden
          className="relative mx-auto aspect-square w-full max-w-[min(34rem,68svh)]"
        >
          {shape ? <Disc shape={shape} ask={ask} arrived={arrived} name={name} /> : null}
        </div>

        <div key={`best-${ask.id}`} className="swap-in max-lg:mx-auto max-lg:w-full max-lg:max-w-sm">
          <p className="text-micro font-semibold tracking-[0.08em] text-brand-muted uppercase">{t('entry.finale.best')}</p>
          <ul className="mt-3 grid gap-2.5">
            {top.map((o) => {
              const photo = photoOf(o.person.id)
              return (
                <li key={o.person.id} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 text-small leading-tight">
                  <span className="grid size-10 place-items-center overflow-hidden rounded-full bg-brand-raised font-semibold">
                    {photo ? <Portrait src={photo} /> : initialOf(name(o.person))}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{name(o.person)}</span>
                    <span className="block truncate text-micro text-brand-muted">{o.person.title}</span>
                  </span>
                  <span className="num font-bold text-amber">{percent(o.fit)}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-center gap-4 text-center">
        <p key={ask.id} className="swap-in max-w-xl text-body text-pretty">
          <NumericText>
            {t(ask.kind === 'job' ? 'entry.finale.jobFit' : 'entry.finale.roleFit', {
              count: ready.length,
              depts,
              role: ask.title,
            })}
          </NumericText>
        </p>
        {calm ? null : (
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={t(playing ? 'entry.finale.pause' : 'entry.finale.play')}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-raised transition-colors hover:bg-on-brand/20"
          >
            {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
          </button>
        )}
      </div>
    </section>
  )
}

/** The circle itself: rings for how ready, a slice per department, the role in the middle. */
function Disc({
  shape,
  ask,
  arrived,
  name,
}: {
  shape: ReturnType<typeof arrange>
  ask: Ask
  arrived: boolean
  name: (person: Employee) => string
}) {
  const { wide, R, size, core, c, faces, top, rings } = shape
  const at = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
  const ranked = [...faces].sort((p, q) => q.fit - p.fit)
  return (
    <>
      <div
        className="absolute top-0 left-0 rounded-full border border-accent/30 bg-[radial-gradient(circle,rgb(47_85_200/0.22),transparent_70%)]"
        style={{ width: 2 * R, height: 2 * R, transform: at(c - R, c - R) }}
      />
      {rings.map(({ fit, r }) => (
        <Fragment key={fit}>
          <div
            className="absolute top-0 left-0 rounded-full border border-accent/15"
            style={{ width: 2 * r, height: 2 * r, transform: at(c - r, c - r) }}
          />
          {wide || fit === READY ? (
            <span
              className="num absolute top-0 left-0 -translate-1/2 rounded bg-brand px-1 text-[0.6875rem] text-brand-muted"
              style={{ transform: at(c, c + r) }}
            >
              {percent(fit)}
            </span>
          ) : null}
        </Fragment>
      ))}
      {DEPARTMENT_ORDER.map((dept, i) => {
        const edge = ((-126 + i * 72) * Math.PI) / 180
        const mid = ((-90 + i * 72) * Math.PI) / 180
        const count = faces.filter((o) => o.person.department === dept).length
        return (
          <Fragment key={dept}>
            <div
              className="absolute top-0 left-0 h-px origin-left bg-linear-to-r from-transparent to-accent/20"
              style={{ width: R, transform: `${at(c, c)} rotate(${edge}rad)` }}
            />
            <span
              className="absolute top-0 left-0 text-[0.75rem] font-semibold whitespace-nowrap text-brand-muted sm:text-small"
              style={{
                transform: at(c + (R + 8) * Math.cos(mid), c + (R + 10) * Math.sin(mid)),
                translate: `${-50 + 50 * Math.cos(mid)}% ${-50 + 50 * Math.sin(mid)}%`,
              }}
            >
              {dept}
              <span className="num ms-1.5 font-normal opacity-75">{count}</span>
            </span>
          </Fragment>
        )
      })}
      {top.map((o, i) => {
        const angle = Math.atan2(o.y - c, o.x - c)
        const length = Math.max(0, Math.hypot(o.x - c, o.y - c) - core - size * 0.62)
        const out = o.x >= c ? 1 : -1
        return (
          <Fragment key={`${ask.id}-${o.person.id}`}>
            <div
              className="finale-late absolute top-0 left-0 h-0.5 origin-left bg-linear-to-r from-accent/90 to-accent/25"
              style={{ width: length, transform: `${at(c + core * Math.cos(angle), c + core * Math.sin(angle))} rotate(${angle}rad)` }}
            />
            <span
              className="finale-late num absolute top-0 left-0 z-20 rounded-full bg-amber px-1.5 text-[0.6875rem] font-bold text-on-accent"
              style={{
                transform: at(o.x + out * (size * 0.62 + 3), o.y),
                translate: `${out < 0 ? -100 : 0}% -50%`,
                animationDelay: `${900 + i * 80}ms`,
              }}
            >
              {percent(o.fit)}
            </span>
          </Fragment>
        )
      })}
      <div
        className="absolute top-0 left-0 z-10 grid place-items-center rounded-full bg-accent p-2 text-center leading-tight font-semibold text-on-accent shadow-[0_0_0_8px_rgb(191_215_255/0.12),0_0_0_18px_rgb(191_215_255/0.06)]"
        style={{ width: 2 * core, height: 2 * core, transform: at(c - core, c - core), fontSize: wide ? '0.8125rem' : '0.625rem' }}
      >
        <span key={ask.id} className="swap-in">
          {ask.title}
        </span>
      </div>
      {ranked.map((o, rank) => {
        const lead = top.includes(o)
        const photo = photoOf(o.person.id)
        // Before it gathers, everyone waits out past the rim in their own direction.
        const x = arrived ? o.x : c + R * 1.2 * Math.cos(o.a)
        const y = arrived ? o.y : c + R * 1.2 * Math.sin(o.a)
        return (
          <span
            key={o.person.id}
            title={`${name(o.person)} · ${percent(o.fit)}`}
            data-lead={lead || undefined}
            className="finale-face absolute top-0 left-0 grid place-items-center overflow-hidden rounded-full bg-brand-raised text-[0.625rem] font-semibold"
            style={
              {
                width: size,
                height: size,
                transform: `${at(x - size / 2, y - size / 2)} scale(${lead ? 1.22 : 1})`,
                opacity: arrived ? (lead ? 1 : 0.3 + 0.6 * Math.max(0, (o.fit - 0.2) / 0.8)) : 0,
                '--d': `${rank * 9}ms`,
              } as CSSProperties
            }
          >
            {photo ? <Portrait src={photo} /> : initialOf(name(o.person))}
          </span>
        )
      })}
    </>
  )
}
