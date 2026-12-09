import { Check, TriangleAlert } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { EmployeePicker } from '@/components/EmployeePicker'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader } from '@/components/ui/Card'
import { Figure, Figures } from '@/components/ui/Figure'
import { LevelBar } from '@/components/ui/LevelBar'
import { Meter } from '@/components/ui/Meter'
import { Num } from '@/components/ui/Num'
import { NumericText } from '@/components/ui/NumericText'
import { SKILLS, skillName } from '@/data/skills'
import { cn } from '@/lib/cn'
import { formatDate, useI18n, useMessage, useName } from '@/lib/i18n'
import { visibleEmployees, type Session } from '@/lib/permissions'
import {
  calcEngagementInDevelopmentPlan,
  calcSkillCompletionRate,
  calcSkillGap,
  generateLearningPath,
  learningOutcomes,
  peakSkillLevel,
  targetRoleOf,
  type Msg,
} from '@/lib/scoring'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

/**
 * One person's plan. The address says who, and for which skill when the visitor
 * came from a gap the work has, so a link always opens the plan it promised.
 */
export default function Learning() {
  const session = useSession() as unknown as Session
  const isGuest = useSession((state) => state.isGuest)
  const { t, locale } = useI18n()
  const name = useName()
  const renderMsg = useMessage()
  const renderTitle = (title: string | Msg) => (typeof title === 'string' ? title : renderMsg(title))
  const employees = useMemo(() => visibleEmployees(session), [session])
  const [params, setParams] = useSearchParams()

  const employee = employees.find((e) => e.id === params.get('person')) ?? employees[0]
  const focus = SKILLS.find((s) => s.id === params.get('skill'))?.id ?? null

  const completedByEmployee = useLearning((s) => s.completed)
  const startedByEmployee = useLearning((s) => s.started)
  const toggleCompleted = useLearning((s) => s.toggleCompleted)
  const toggleStarted = useLearning((s) => s.toggleStarted)

  const path = useMemo(
    () => (employee ? generateLearningPath(employee, undefined, focus) : null),
    [employee, focus],
  )
  const gap = useMemo(() => (employee ? calcSkillGap(employee, targetRoleOf(employee)) : null), [employee])
  const outcomes = useMemo(() => (employee ? learningOutcomes(employee) : []), [employee])

  if (!employee || !path || !gap) {
    return <p className="text-body text-haze">{t('learning.noEmployees')}</p>
  }

  // Asking for a skill the person already has shows the career plan instead.
  const planFocus = path.targetSkill === focus ? focus : null
  const completed = completedByEmployee[employee.id] ?? []
  const started = startedByEmployee[employee.id] ?? []
  const completion = calcSkillCompletionRate(employee, completed, path)
  const engagement = calcEngagementInDevelopmentPlan(employee, started, path)
  const role = targetRoleOf(employee)

  return (
    <div className="space-y-10">
      <PageHeader
        title={t('nav.learning')}
        summary={t('learning.hint')}
        action={
          <EmployeePicker
            employees={employees}
            value={employee.id}
            onChange={(person) => setParams({ person }, { replace: true })}
          />
        }
      />

      <div className="max-w-4xl">
        <p aria-live="polite" className="text-title leading-snug font-semibold tracking-[-0.01em]">
          <NumericText>
            {path.targetSkillName
              ? t('learning.lead', {
                  name: name(employee),
                  skill: path.targetSkillName,
                  from: path.fromLevel.toFixed(1),
                  to: path.toLevel.toFixed(1),
                })
              : t('learning.leadMet', { name: name(employee), role: role.title })}
          </NumericText>
        </p>
        {focus ? (
          <p className="mt-2 text-body text-haze">
            {planFocus
              ? t('learning.focus', { skill: skillName(focus) })
              : t('learning.focusMet', { name: name(employee), skill: skillName(focus) })}{' '}
            <Link
              to={`/learning?person=${employee.id}`}
              className="inline-flex min-h-11 items-center rounded-lg text-small font-semibold text-sky hover:underline"
            >
              {t('learning.focusClear')}
            </Link>
          </p>
        ) : null}
      </div>

      {isGuest ? <p className="text-small text-warn">{t('demo.example')}</p> : null}

      <Figures>
        <Figure
          label={focus && path.targetSkill === focus ? t('learning.focusSkill') : t('learning.primaryGap')}
          value={<span className="block pt-1 text-section leading-snug">{path.targetSkillName ?? t('common.none')}</span>}
          note={path.targetSkill ? `${path.fromLevel.toFixed(1)} → ${path.toLevel.toFixed(1)}` : undefined}
        />
        <Figure
          label={t('learning.completionRate')}
          value={<Num value={completion.rate * 100} suffix="%" />}
          note={t('learning.completionNote', {
            completed: completion.completed,
            assigned: completion.assigned,
            started: engagement.started,
          })}
        />
        <Figure
          label={t('learning.targetRole')}
          value={<span className="block pt-1 text-section leading-snug">{role.title}</span>}
          note={t('learning.rolePassed', { met: gap.metCount, total: gap.requiredCount })}
        />
        <Figure
          label={t('learning.currentSkills')}
          value={<Num value={employee.skills.length} />}
          note={t('learning.highest', { level: peakSkillLevel(employee).toFixed(1) })}
        />
      </Figures>

      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader title={t('learning.pathTitle')} hint={renderMsg(path.method)} />
          <div className="px-5 pb-5 sm:px-7">
            <Meter value={completion.rate} />
            {completion.assigned > 0 && completion.completed === completion.assigned ? (
              <div role="status" className="mt-5 rounded-field bg-panel-raised p-5">
                <p className="text-body font-semibold">{t('learning.done')}</p>
                <Link
                  to={`/tracking?person=${employee.id}`}
                  className="mt-1 inline-flex min-h-11 items-center rounded-lg text-small font-semibold text-sky hover:underline"
                >
                  {t('learning.toTracking', { name: name(employee) })}
                </Link>
              </div>
            ) : null}
            {path.steps.length === 0 ? (
              <p className="mt-5 text-body text-haze">
                <NumericText>{t('learning.pathComplete', { name: name(employee), role: role.title })}</NumericText>
              </p>
            ) : (
              <ol className="mt-2 divide-y divide-line">
                {path.steps.map((step) => {
                  const done = completed.includes(step.id)
                  const title = renderTitle(step.title)
                  return (
                    <li key={step.id} className="flex gap-3 py-5">
                      <button
                        onClick={() => toggleCompleted(employee.id, step.id, planFocus)}
                        aria-pressed={done}
                        aria-label={t('learning.markDone', { title })}
                        className="group -m-2 grid size-11 shrink-0 place-items-center self-start rounded-full"
                      >
                        <span
                          className={cn(
                            'grid size-7 place-items-center rounded-full border-2 transition-[background-color,border-color,scale] duration-200 ease-out group-active:scale-90',
                            done ? 'border-sky bg-sky text-panel' : 'border-line-strong group-hover:border-sky',
                          )}
                        >
                          <Check
                            size={16}
                            strokeWidth={3}
                            aria-hidden
                            className={cn(
                              'transition-[opacity,scale] duration-200 ease-out',
                              done ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
                            )}
                          />
                        </span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={cn('text-body leading-snug font-semibold', done && 'text-haze')}>{title}</p>
                        <p className="mt-1.5 text-small text-haze">
                          <NumericText>{renderMsg(step.rationale)}</NumericText>
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                          <Badge tone={step.synthesized ? 'sky' : 'muted'}>{step.type}</Badge>
                          <span className="num text-small text-haze">
                            {t('common.hours', { count: step.durationHours })}
                          </span>
                          {!done ? (
                            <button
                              onClick={() => toggleStarted(employee.id, step.id, planFocus)}
                              className="min-h-11 rounded-lg text-small font-semibold text-sky hover:underline"
                            >
                              {started.includes(step.id) ? t('learning.unmarkStarted') : t('learning.markStarted')}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <div data-guide="5" className="scroll-mt-20">
            <Card>
              <CardHeader title={t('learning.outcomeTitle')} hint={t('learning.outcomeHint')} />
              <div className="divide-y divide-line px-5 pb-3 sm:px-7">
                {outcomes.length === 0 ? (
                  <p className="pb-4 text-small text-haze">{t('learning.noHistory')}</p>
                ) : (
                  outcomes.map(({ record, outcome }) => (
                    <div key={record.title} className="py-5 first:pt-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-body leading-snug font-semibold">{record.title}</p>
                        <span
                          className={cn('num shrink-0 text-section leading-none font-semibold', outcome.lowOutcomeFlag ? 'text-warn' : 'text-sky')}
                        >
                          {outcome.delta >= 0 ? '+' : ''}
                          {outcome.delta.toFixed(2)}
                        </span>
                      </div>
                      <p className="mt-1 text-small text-haze">
                        <NumericText>
                          {`${record.type} · ${t('learning.completedOn', {
                            skill: skillName(record.targetSkill),
                            date: formatDate(record.completedOn, locale),
                          })}`}
                        </NumericText>
                      </p>
                      <p className="num mt-2 text-small">
                        {outcome.before.toFixed(2)} → {outcome.after.toFixed(2)}
                      </p>
                      <LevelBar level={outcome.after} required={outcome.before} className="mt-2" />
                      <p className={cn('mt-2 flex items-start gap-2 text-small', outcome.lowOutcomeFlag ? 'text-warn' : 'text-haze')}>
                        {outcome.lowOutcomeFlag ? <TriangleAlert size={18} aria-hidden className="mt-1 shrink-0" /> : null}
                        <span>
                          <NumericText>{renderMsg(outcome.message)}</NumericText>
                        </span>
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader title={t('learning.gapTitle')} hint={t('learning.gapHint', { role: role.title })} />
            <ul className="space-y-5 px-5 pb-6 sm:px-7">
              {gap.gaps.map((item) => (
                <li key={item.skillId}>
                  <div className="flex items-baseline justify-between gap-3 text-small">
                    <span className="font-semibold">{item.skillName}</span>
                    <span className="shrink-0">
                      <span className={cn('num font-semibold', item.gap > 0 && 'text-warn')}>{item.current.toFixed(1)}</span>{' '}
                      <span className="text-haze">
                        <NumericText>{t('level.target', { level: item.required.toFixed(1) })}</NumericText>
                      </span>
                    </span>
                  </div>
                  <LevelBar level={item.current} required={item.required} className="mt-2" />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
