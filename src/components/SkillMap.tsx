import { ChevronDown } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { SKILLS, skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { useCoarsePointer } from '@/hooks/useCoarsePointer'
import { cn } from '@/lib/cn'
import { useName, useT } from '@/lib/i18n'
import {
  calcWorkforceHealth,
  isOverloaded,
  OWNERSHIP_BAR,
  personToGrow,
  sharedSkillEdges,
  skillLevelOf,
} from '@/lib/scoring'
import { byDepartment } from '@/lib/skillMap'

import { photoOf } from '@/data/avatars'

import { carryAvatar, initialOf, Portrait } from './ui/Avatar'
import { NumericText } from './ui/NumericText'

const round1 = (n: number) => Math.round(n * 10) / 10

/** Within this much of the level the work needs counts as close. */
const NEAR = 0.5
/** Past this many, a group shows faces rather than named rows. */
const ROWS = 6

/**
 * Everyone in the company, one face each. With no skill chosen they stand with
 * their department. Choose one and they split into three plain groups: at the
 * level the work needs, close to it, and further off, so the answer is a count
 * and a set of faces rather than a chart to decode.
 */
export function SkillMap({
  employees,
  skill,
  onSkill,
  spotlight,
}: {
  employees: Employee[]
  skill: SkillId | null
  onSkill: (skill: SkillId | null) => void
  /** Someone the page is talking about, ringed on the map while that is pointed at. */
  spotlight?: string | null
}) {
  const t = useT()
  const name = useName()
  const navigate = useNavigate()
  const coarse = useCoarsePointer()
  const field = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [cursor, setCursor] = useState(0)

  useLayoutEffect(() => {
    const node = field.current
    if (!node) return
    const measure = () => setWidth(node.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const shown = skill
  const space = width || 880
  const health = useMemo(() => calcWorkforceHealth(employees), [employees])
  const edges = useMemo(() => sharedSkillEdges(employees), [employees])
  const layout = useMemo(() => byDepartment(employees, space), [employees, space])

  // A skill no job or project asks for is drawn against the level at which a
  // person can lead it, and the words must not claim that work needs it.
  const wanted = health.demand.find((d) => d.skillId === shown)?.requiredLevel
  const needed = wanted ?? OWNERSHIP_BAR
  const ranked = useMemo(
    () =>
      shown
        ? employees
            .filter((e) => skillLevelOf(e, shown) > 0)
            .sort((a, b) => skillLevelOf(b, shown) - skillLevelOf(a, shown))
        : [],
    [employees, shown],
  )
  const passing = ranked.filter((e) => skillLevelOf(e, shown!) >= needed).length
  const grow = useMemo(() => (shown ? personToGrow(shown, employees) : null), [shown, employees])
  const groups = useMemo(() => {
    if (!shown) return null
    const level = (e: Employee) => skillLevelOf(e, shown)
    return {
      pass: ranked.filter((e) => level(e) >= needed),
      near: ranked.filter((e) => level(e) < needed && level(e) >= round1(needed - NEAR)),
      far: ranked.filter((e) => level(e) < round1(needed - NEAR)),
      without: employees.filter((e) => level(e) === 0),
    }
  }, [shown, ranked, employees, needed])

  // Reading order for the arrow keys on the department view.
  const order = employees

  const choices = useMemo(() => {
    const urgent = [
      ...health.criticalSkillGaps.map((g) => g.skillId),
      ...health.atRiskSkills.filter((s) => s.urgent).map((s) => s.skillId),
    ]
    const others = health.demand.map((d) => d.skillId)
    const list = [...new Set([...urgent, ...others])].slice(0, 4)
    return list
  }, [health])

  const person = employees.find((e) => e.id === active) ?? null
  const spot = person ? layout.spots.get(person.id) : undefined
  const linked = useMemo(
    () => (active ? new Set(edges.filter((e) => e.a === active || e.b === active).flatMap((e) => [e.a, e.b])) : null),
    [active, edges],
  )

  const open = (event: MouseEvent<HTMLElement>, id: string) => {
    event.stopPropagation()
    carryAvatar(event.currentTarget.querySelector<HTMLElement>('[data-avatar]') ?? event.currentTarget)
    navigate(`/employees/${id}`)
  }

  /** One face: a cut-out photo, or an initial when there is none. */
  const face = (e: Employee, size: string, quiet = false) => {
    const photo = photoOf(e.id)
    return (
      <span
        data-avatar
        className={cn(
          'grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-raised text-small leading-none font-semibold text-on-brand transition-[scale] duration-200',
          size,
          quiet && 'opacity-60 grayscale',
          isOverloaded(e) && 'ring-2 ring-amber ring-offset-2 ring-offset-brand',
          grow?.id === e.id && 'ring-2 ring-accent ring-offset-2 ring-offset-brand',
          spotlight === e.id && 'scale-110 ring-4 ring-accent ring-offset-2 ring-offset-brand',
        )}
      >
        {photo ? <Portrait src={photo} /> : initialOf(name(e))}
      </span>
    )
  }

  const move = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (cursor + step + order.length) % order.length
    setCursor(next)
    field.current?.querySelector<HTMLElement>(`[data-person="${order[next].id}"]`)?.focus()
  }

  return (
    <section aria-labelledby="skill-map" className="on-brand unboxed text-on-brand">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="skill-map" className="text-section leading-tight font-semibold">
          {shown ? skillName(shown) : t('map.title')}
        </h2>
        <p className="text-small text-brand-muted" aria-live="polite">
          <NumericText>
            {!shown
              ? t('map.hint')
              : wanted === undefined
                ? t('map.idle', { count: passing, level: needed.toFixed(1) })
                : passing
                  ? t('map.pass', { count: passing })
                  : t('map.nobody')}
          </NumericText>
        </p>
      </div>

      <div
        role="group"
        aria-label={t('map.pick')}
        className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] @xl:mx-0 @xl:flex-wrap @xl:overflow-visible @xl:px-0"
      >
        <Chip pressed={skill === null} onClick={() => onSkill(null)}>
          {t('map.all')}
        </Chip>
        {choices.map((id) => (
          <Chip key={id} pressed={skill === id} onClick={() => onSkill(id)}>
            {skillName(id)}
          </Chip>
        ))}
        <label
          className={cn(
            'relative inline-flex shrink-0 items-center rounded-full',
            skill && !choices.includes(skill) ? 'bg-accent text-on-accent' : 'bg-brand-raised text-on-brand',
          )}
        >
          <span className="sr-only">{t('map.more')}</span>
          <select
            value={skill && !choices.includes(skill) ? skill : ''}
            onChange={(e) => onSkill((e.target.value || null) as SkillId | null)}
            className="h-11 max-w-52 appearance-none rounded-full bg-transparent pr-10 pl-5 text-small font-semibold"
          >
            <option value="" disabled className="bg-panel text-text">
              {t('map.more')}
            </option>
            {SKILLS.filter((s) => !choices.includes(s.id)).map((s) => (
              <option key={s.id} value={s.id} className="bg-panel text-text">
                {s.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-4" />
        </label>
      </div>

      <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-micro text-brand-muted">
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="grid size-5 place-items-center overflow-hidden rounded-full bg-dot text-[0.625rem] font-semibold text-on-brand"
          >
            {photoOf(employees[0]?.id) ? (
              <Portrait src={photoOf(employees[0]?.id)!} />
            ) : (
              initialOf(name(employees[0] ?? { name: 'ก', nameLatin: 'K' }))
            )}
          </span>
          <NumericText>{t('map.legend.dot')}</NumericText>
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-5 rounded-full bg-dot ring-2 ring-amber ring-offset-1 ring-offset-brand" />
          <NumericText>{t('map.legend.over')}</NumericText>
        </li>
        {shown ? null : <li className="max-[480px]:hidden">{t(coarse ? 'map.legend.tap' : 'map.legend.hover')}</li>}
      </ul>

      <div
        ref={field}
        hidden={Boolean(shown)}
        className="relative mt-4"
        style={{ height: layout.height }}
        onPointerLeave={() => !coarse && setActive(null)}
        onClick={() => coarse && setActive(null)}
      >
        {/* Who shares a skill with whom, while people stand with their department. */}
        <svg
          aria-hidden
          width={space}
          height={layout.height}
          className="pointer-events-none absolute inset-0"
        >
          {edges.map((edge) => {
            const a = layout.spots.get(edge.a)!
            const b = layout.spots.get(edge.b)!
            const lit = edge.a === active || edge.b === active
            return (
              <line
                key={`${edge.a}-${edge.b}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="var(--color-accent)"
                strokeWidth={lit ? 1.5 : 1}
                opacity={lit ? 0.75 : active ? 0.02 : 0.07}
              />
            )
          })}
        </svg>

        {layout.labels.map((label) => (
          <Link
            key={label.text}
            to={`/employees?department=${label.text}`}
            className="absolute -translate-1/2 rounded-full px-3 py-1 text-small font-semibold text-brand-muted transition-colors duration-200 hover:text-on-brand"
            style={{ left: label.x, top: label.y }}
          >
            {label.text}
          </Link>
        ))}

        <div role="group" aria-label={t('constellation.label', { count: employees.length })} onKeyDown={move}>
          {order.map((e, index) => {
            const at = layout.spots.get(e.id)!
            const dimmed = linked !== null && !linked.has(e.id) && e.id !== active
            const photo = photoOf(e.id)
            return (
              <button
                key={e.id}
                data-person={e.id}
                tabIndex={index === Math.min(cursor, order.length - 1) ? 0 : -1}
                aria-label={`${name(e)}, ${e.title}`}
                onPointerEnter={() => !coarse && setActive(e.id)}
                onFocus={() => {
                  setCursor(index)
                  if (!coarse) setActive(e.id)
                }}
                onBlur={() => !coarse && setActive(null)}
                onClick={(event) => {
                  event.stopPropagation()
                  // A finger cannot hover, so the first tap says who this is.
                  if (coarse && active !== e.id) {
                    setActive(e.id)
                    return
                  }
                  carryAvatar(event.currentTarget.firstElementChild as HTMLElement)
                  navigate(`/employees/${e.id}`)
                }}
                className={cn(
                  'absolute top-0 left-0 animate-[dot-in_420ms_var(--ease-out)_backwards] rounded-full transition-[transform,opacity] duration-600 ease-out',
                  e.id === active && 'z-10',
                )}
                style={{
                  width: layout.dot,
                  height: layout.dot,
                  transform: `translate(${at.x - layout.dot / 2}px, ${at.y - layout.dot / 2}px) scale(${at.scale})`,
                  opacity: dimmed ? 0.25 : 1,
                  // On arrival the dots sweep in along the scale, without moving the page.
                  animationDelay: `${Math.round((at.x / space) * 360)}ms`,
                }}
              >
                <span
                  data-avatar
                  className={cn(
                    'grid size-full place-items-center overflow-hidden rounded-full text-small leading-none font-semibold transition-[background-color,color,scale,filter] duration-200',
                    // A cut-out face stands on the map itself, with no disc behind it.
                    photo ? 'bg-transparent' : 'bg-accent text-on-accent',
                    e.id === active && 'scale-120',
                    isOverloaded(e) && 'ring-2 ring-amber ring-offset-2 ring-offset-brand',
                  )}
                >
                  {photo ? <Portrait src={photo} /> : initialOf(name(e))}
                </span>
              </button>
            )
          })}
        </div>

        {person && spot ? (
          <div
            className={cn(
              'absolute z-20 w-max max-w-60 rounded-field bg-panel px-4 py-3 text-text shadow-float',
              !coarse && 'pointer-events-none',
            )}
            style={{
              left: Math.min(Math.max(spot.x, 120), Math.max(120, space - 120)),
              top: spot.y,
              transform:
                spot.y > 130
                  ? `translate(-50%, calc(-100% - ${layout.dot * 0.8}px))`
                  : `translate(-50%, ${layout.dot * 0.8}px)`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-small font-semibold">{name(person)}</p>
            <p className="text-micro text-haze">
              {person.title} · {person.department}
            </p>
            <p className={cn('mt-1 text-micro', isOverloaded(person) ? 'text-warn' : 'text-haze')}>
              <NumericText>
                {t('ask.load', { workload: person.workload })}
              </NumericText>
            </p>
            {linked ? (
              <p className="text-micro text-haze">
                <NumericText>{t('map.shares', { count: Math.max(0, linked.size - 1) })}</NumericText>
              </p>
            ) : null}
            {coarse ? (
              <Link
                to={`/employees/${person.id}`}
                className="mt-2 flex min-h-11 items-center justify-center rounded-full bg-signal px-4 text-small font-semibold text-on-signal"
              >
                {t('constellation.viewProfile')}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      {shown ? null : (
        <p className="mt-4 text-micro text-brand-muted">
          <NumericText>{t('map.lines')}</NumericText>
        </p>
      )}

      {shown && groups ? (
        <div key={shown} className="mt-6">
          <div className="ruled grid [--rule-row:1.5rem] @2xl:grid-cols-3">
            {(['pass', 'near', 'far'] as const).map((kind) => {
              const people = groups[kind]
              const rows = kind === 'far' ? [] : people.slice(0, ROWS)
              const faces = kind === 'far' ? people : people.slice(ROWS)
              return (
                <section key={kind} aria-labelledby={`map-${kind}`} className="border-t border-line-strong pt-4">
                  <h3 id={`map-${kind}`} className="flex items-baseline justify-between gap-3">
                    <span className={cn('text-body font-semibold', kind === 'pass' && 'text-accent')}>
                      {t(`map.group.${kind}`)}
                    </span>
                    <span className="num text-title leading-none font-semibold">{people.length}</span>
                  </h3>
                  <p className="mt-1 text-micro text-brand-muted">
                    <NumericText>
                      {t(`map.group.${kind}Note`, {
                        level: needed.toFixed(1),
                        near: round1(needed - NEAR).toFixed(1),
                      })}
                    </NumericText>
                  </p>
                  {people.length === 0 ? (
                    <p className="mt-4 text-small text-brand-muted">{t('map.group.empty')}</p>
                  ) : null}
                  {rows.length ? (
                    <ul className="mt-3">
                      {rows.map((e, i) => {
                        const level = skillLevelOf(e, shown)
                        const short = round1(needed - level)
                        return (
                          <li
                            key={e.id}
                            className="animate-[dot-in_420ms_var(--ease-out)_backwards]"
                            style={{ animationDelay: `${i * 40}ms` }}
                          >
                            <button
                              data-person={e.id}
                              onClick={(event) => open(event, e.id)}
                              className="flex min-h-14 w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left transition-colors duration-150 hover:bg-brand-raised"
                            >
                              {face(e, 'size-10')}
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-body leading-snug font-semibold">{name(e)}</span>
                                <span
                                  className={cn(
                                    'block text-micro leading-snug',
                                    grow?.id === e.id ? 'font-semibold text-accent' : isOverloaded(e) ? 'text-amber' : 'text-brand-muted',
                                  )}
                                >
                                  <NumericText>
                                    {grow?.id === e.id && short > 0
                                      ? t('map.tag.grow', { gap: short.toFixed(1) })
                                      : ranked[0]?.id === e.id
                                        ? `${t('map.tag.best')} · ${t('ask.load', { workload: e.workload })}`
                                        : t('ask.load', { workload: e.workload })}
                                  </NumericText>
                                </span>
                              </span>
                              <span className="num text-section font-semibold">{level.toFixed(1)}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                  {faces.length ? (
                    <ul className="mt-4 flex flex-wrap gap-2 px-1">
                      {faces.map((e, i) => (
                        <li
                          key={e.id}
                          className="animate-[dot-in_420ms_var(--ease-out)_backwards]"
                          style={{ animationDelay: `${Math.min(i, 20) * 20}ms` }}
                        >
                          <button
                            data-person={e.id}
                            aria-label={`${name(e)}, ${skillLevelOf(e, shown).toFixed(1)}`}
                            title={`${name(e)} · ${skillLevelOf(e, shown).toFixed(1)}`}
                            onClick={(event) => open(event, e.id)}
                            className="block rounded-full transition-[scale] duration-150 hover:scale-110"
                          >
                            {face(e, 'size-9')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              )
            })}
          </div>
          {groups.without.length ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line pt-4">
              <p className="text-small text-brand-muted">
                <NumericText>{t('map.none', { count: groups.without.length })}</NumericText>
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {groups.without.map((e) => (
                  <li key={e.id}>
                    <button
                      data-person={e.id}
                      aria-label={name(e)}
                      title={name(e)}
                      onClick={(event) => open(event, e.id)}
                      className="block rounded-full transition-[scale] duration-150 hover:scale-110"
                    >
                      {face(e, 'size-7', true)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        'min-h-11 shrink-0 rounded-full px-5 text-small font-semibold transition-[background-color,color,scale] duration-150 active:scale-[0.97]',
        pressed ? 'bg-accent text-on-accent' : 'bg-brand-raised text-on-brand hover:bg-dot',
      )}
    >
      {children}
    </button>
  )
}
