import { useMemo, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { EmployeePicker } from '@/components/EmployeePicker'
import { PageHeader } from '@/components/PageHeader'
import { SkillGrowth } from '@/components/SkillGrowth'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Figure, Figures } from '@/components/ui/Figure'
import { NumericText } from '@/components/ui/NumericText'
import { Num } from '@/components/ui/Num'
import { skillName } from '@/data/skills'
import type { Employee } from '@/data/types'
import { useShortList } from '@/hooks/useShortList'
import { cn } from '@/lib/cn'
import { useI18n, useMessage, useName, useText, type TFunction } from '@/lib/i18n'
import { canViewPerformance, visibleEmployees, type Session } from '@/lib/permissions'
import {
  avgMonthlyGrowth,
  calcEngagementInDevelopmentPlan,
  calcManagerSatisfaction,
  calcPromotionReadiness,
  calcSkillCompletionRate,
  calcSkillGap,
  calcTimeToCompetency,
  calcWorkforceHealth,
  generateLearningPath,
  GROWTH_TREND_PER_MONTH,
  learningOutcomes,
  summariseTeam,
  targetRoleOf,
  isOverloaded,
} from '@/lib/scoring'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

type Mode = 'individual' | 'team'

/**
 * How people and teams are developing. Where a figure cannot be worked out from
 * the data, the screen says so instead of printing one. The address holds the
 * view and the person, so the back button returns to the team.
 */
export default function Tracking() {
  const session = useSession() as unknown as Session
  const isGuest = useSession((state) => state.isGuest)
  const { t } = useI18n()
  const employees = useMemo(() => visibleEmployees(session), [session])
  const [params, setParams] = useSearchParams()
  const asked = employees.find((e) => e.id === params.get('person'))
  const employee = asked ?? employees[0]
  const mode: Mode = employees.length === 1 || asked ? 'individual' : 'team'

  if (!employee) return <p className="text-body text-haze">{t('tracking.noData')}</p>

  return (
    <div className="space-y-10">
      <PageHeader
        title={t('nav.tracking')}
        summary={t('tracking.hint')}
        action={
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-3">
            {employees.length > 1 ? (
              <div role="group" aria-label={t('tracking.view')} className="flex rounded-full bg-panel-raised p-1">
                {(['team', 'individual'] as Mode[]).map((option) => (
                  <button
                    key={option}
                    onClick={() => setParams(option === 'team' ? {} : { person: employee.id })}
                    aria-pressed={mode === option}
                    className={cn(
                      'min-h-11 rounded-full px-5 text-small font-semibold transition-colors duration-150',
                      mode === option ? 'bg-panel text-text' : 'text-haze hover:text-text',
                    )}
                  >
                    {option === 'individual' ? t('tracking.individual') : t('tracking.team')}
                  </button>
                ))}
              </div>
            ) : null}
            {mode === 'individual' ? (
              <EmployeePicker
                employees={employees}
                value={employee.id}
                onChange={(person) => setParams({ person }, { replace: true })}
              />
            ) : null}
          </div>
        }
      />

      {isGuest ? <p className="text-small text-warn">{t('demo.example')}</p> : null}

      {mode === 'individual' ? (
        <IndividualTracking employee={employee} session={session} />
      ) : (
        <TeamTracking employees={employees} />
      )}
    </div>
  )
}

function IndividualTracking({ employee, session }: { employee: Employee; session: Session }) {
  const { t } = useI18n()
  const name = useName()
  const text = useText()
  const renderMsg = useMessage()
  const completedByEmployee = useLearning((s) => s.completed)
  const startedByEmployee = useLearning((s) => s.started)

  const focus = useLearning((s) => s.focus[employee.id])

  const path = generateLearningPath(employee, undefined, focus)
  const completion = calcSkillCompletionRate(employee, completedByEmployee[employee.id] ?? [], path)
  const engagement = calcEngagementInDevelopmentPlan(employee, startedByEmployee[employee.id] ?? [], path)
  const ofPlan = (note: string) => (focus ? `${t('tracking.planFor', { skill: skillName(focus) })}: ${note}` : note)
  const timeToCompetency = calcTimeToCompetency(employee)
  const satisfaction = calcManagerSatisfaction(employee)
  const readiness = calcPromotionReadiness(employee)
  const gap = calcSkillGap(employee, targetRoleOf(employee))
  const outcomes = learningOutcomes(employee)
  const growth = avgMonthlyGrowth(employee)

  const managerReviews = employee.skills.flatMap((s) =>
    s.evidence.filter((e) => e.kind === 'Manager Review').map((e) => ({ ...e, skillId: s.skillId })),
  )
  const peerFeedback = employee.skills.flatMap((s) =>
    s.evidence.filter((e) => e.kind === 'Peer Feedback').map((e) => ({ ...e, skillId: s.skillId })),
  )
  const assessments = employee.skills.flatMap((s) =>
    s.evidence.filter((e) => e.kind === 'Assessment').map((e) => ({ ...e, skillId: s.skillId })),
  )

  return (
    <div className="space-y-12">
      <Card>
        <CardHeader
          title={t('tracking.growthTitle')}
          hint={t('tracking.growthHint', { name: name(employee), rate: `+${growth.toFixed(2)}` })}
        />
        <div className="px-5 pb-6 sm:px-7">
          <SkillGrowth employee={employee} />
        </div>
      </Card>

      <section aria-labelledby="impact">
        <h2 id="impact" className="text-title font-semibold">
          {t('tracking.impactTitle')}
        </h2>
        <p className="mt-1 mb-6 text-small text-haze">{t('tracking.impactHint')}</p>
        <Figures>
          <Figure
            label={t('learning.completionRate')}
            value={<Num value={completion.rate * 100} suffix="%" />}
            note={ofPlan(t('tracking.completionNote', { completed: completion.completed, assigned: completion.assigned }))}
          />
          <Figure
            label={t('tracking.engagement')}
            value={<Num value={engagement.rate * 100} suffix="%" />}
            note={ofPlan(t('tracking.engagementNote', { started: engagement.started, assigned: engagement.assigned }))}
          />
          {timeToCompetency.averageMonths === null ? (
            <Figure
              label={t('tracking.timeToCompetency')}
              value={<span className="block pt-1 text-section leading-snug text-haze">{t('tracking.notMeasurable')}</span>}
              note={t('tracking.notMeasurableNote')}
            />
          ) : (
            <Figure
              label={t('tracking.timeToCompetency')}
              value={<Num value={timeToCompetency.averageMonths} decimals={1} suffix={` ${t('common.monthsUnit')}`} />}
              note={timeToCompetency.perSkill
                .map((r) => t('tracking.perSkillMonths', { skill: r.skillName, months: r.months }))
                .join(', ')}
            />
          )}
          <Figure
            label={t('tracking.managerSatisfaction')}
            value={<Num value={satisfaction.score * 100} suffix="%" />}
            note={renderMsg(satisfaction.basis)}
          />
        </Figures>

        <h3 className="mt-10 text-section font-semibold">{t('tracking.improvement')}</h3>
        {outcomes.length === 0 ? (
          <p className="mt-2 text-small text-haze">{t('learning.noHistory')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {outcomes.map(({ record, outcome }) => (
              <li key={record.title} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                <span className="min-w-0">
                  <span className="block text-body leading-snug font-semibold">{record.title}</span>
                  <span className="text-small text-haze">{skillName(record.targetSkill)}</span>
                </span>
                <span className="flex items-center gap-4">
                  <span className="num text-small text-haze">
                    {outcome.before.toFixed(2)} → {outcome.after.toFixed(2)}
                  </span>
                  <Badge tone={outcome.lowOutcomeFlag ? 'warn' : 'sky'}>
                    {outcome.lowOutcomeFlag ? t('tracking.notLanded') : t('tracking.landed')}{' '}
                    <span className="num">
                      {outcome.delta >= 0 ? '+' : ''}
                      {outcome.delta.toFixed(2)}
                    </span>
                  </Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-2">
        <Card>
          <CardHeader title={t('tracking.careerTitle')} hint={t('tracking.careerHint')} />
          <dl className="divide-y divide-line px-5 pb-3 text-small sm:px-7">
            <Row label={t('tracking.careerGoal')} value={readiness.roleTitle} />
            <Row label={t('term.readiness')} value={<Num value={readiness.score * 100} suffix="%" />} />
            <Row
              label={t('tracking.gapReduction')}
              value={
                <NumericText>{t('tracking.gapPassed', { met: gap.metCount, total: gap.requiredCount })}</NumericText>
              }
            />
            <Row label={t('term.mobility')} value={<InternalMobilityValue employeeId={employee.id} />} />
            <Row
              label={t('tracking.roleChanges')}
              value={
                <NumericText>
                  {t('tracking.roleTenure', { years: employee.yearsInRole, total: employee.yearsExperience })}
                </NumericText>
              }
            />
            <div className="py-4">
              <dt className="font-semibold">{t('tracking.stillMissing')}</dt>
              <dd className="mt-2">
                {readiness.missingSkills.length === 0 ? (
                  <p className="text-haze">{t('tracking.allMet')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {readiness.missingSkills.map((item) => (
                      <li key={item.skillId} className="flex justify-between gap-3">
                        <span>{item.skillName}</span>
                        <span className="num text-warn">
                          {item.current.toFixed(1)} → {item.required.toFixed(1)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardHeader
            title={t('term.performance')}
            hint={t('tracking.performanceHint')}
            right={
              canViewPerformance(session, employee.id) ? (
                <span className="text-right">
                  <Num value={employee.performance} decimals={1} className="text-title leading-none text-sky" />
                  <span className="block text-micro text-haze">{t('common.outOfFive')}</span>
                </span>
              ) : null
            }
          />
          <div className="space-y-6 px-5 pb-6 sm:px-7">
            <EvidenceList
              label={t('tracking.projectOutcome')}
              items={employee.projects.map((p) => `${p.name}, ${p.role} (${p.year})`)}
              t={t}
            />
            <EvidenceList
              label={t('tracking.managerAssessment')}
              items={managerReviews.map((e) => `${skillName(e.skillId)}: ${text(e.detail)} (${e.year})`)}
              t={t}
            />
            <EvidenceList
              label={t('tracking.peerFeedback')}
              items={peerFeedback.map((e) => `${skillName(e.skillId)}: ${text(e.detail)} (${e.year})`)}
              t={t}
            />
            <EvidenceList
              label={t('tracking.assessment')}
              items={assessments.map((e) => `${skillName(e.skillId)}: ${text(e.detail)} (${e.year})`)}
              t={t}
            />
          </div>
        </Card>
      </div>
    </div>
  )
}

function InternalMobilityValue({ employeeId }: { employeeId: string }) {
  const { t } = useI18n()
  const health = calcWorkforceHealth()
  const option = health.internalMobility.find((m) => m.employee.id === employeeId)
  if (!option) return <span className="text-haze">{t('tracking.mobilityNone')}</span>
  return (
    <span>
      {option.role.title} <span className="num text-sky">{Math.round(option.pctMet * 100)}%</span>
    </span>
  )
}

function TeamTracking({ employees }: { employees: Employee[] }) {
  const { t } = useI18n()
  const name = useName()
  const completed = useLearning((s) => s.completed)
  const started = useLearning((s) => s.started)
  const focus = useLearning((s) => s.focus)
  const rollup = summariseTeam(employees, { completed, started, focus })
  const { shown, short, showAll } = useShortList(rollup.rows)
  // A column that is zero for everyone says nothing yet; it appears once learning starts.
  const showCompletion = rollup.rows.some((row) => row.completion.rate > 0)
  const showEngagement = rollup.rows.some((row) => row.engagement.rate > 0)

  return (
    <div className="space-y-12">
      <Figures>
        <Figure
          label={t('dashboard.kpi.coverage')}
          value={<Num value={rollup.skillCoverage * 100} suffix="%" />}
          note={t('tracking.coverageNote', { covered: rollup.coveredCount, total: rollup.demandCount })}
        />
        <Figure
          label={t('tracking.avgReadiness')}
          value={<Num value={rollup.averageReadiness * 100} suffix="%" />}
          note={t('tracking.highPotentialNote', { count: rollup.highPotentialCount })}
        />
        <Figure
          label={t('tracking.avgCompletion')}
          value={<Num value={rollup.averageCompletionRate * 100} suffix="%" />}
          note={t('tracking.avgCompletionNote')}
        />
        <Figure
          label={t('tracking.mobilityRate')}
          value={<Num value={rollup.internalMobilityRate * 100} suffix="%" />}
          note={t('tracking.mobilityNote', { count: rollup.mobileCount })}
        />
      </Figures>

      <section aria-labelledby="per-person">
        <h2 id="per-person" className="text-title font-semibold">
          {t('tracking.perPerson')}
        </h2>
        <p className="mt-1 text-small text-haze">{t('tracking.perPersonHint')}</p>

        <ul className="mt-4 divide-y divide-line border-y border-line @4xl:hidden">
          {shown.map((row) => (
            <li key={row.employee.id}>
              <Link to={`/tracking?person=${row.employee.id}`} className="block py-5">
                <span className="flex items-center gap-3">
                  <Avatar person={row.employee} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body leading-snug font-semibold">{name(row.employee)}</span>
                    <span className="block text-small leading-snug text-haze">{row.employee.title}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <Num value={row.readiness.score * 100} suffix="%" className="text-section leading-none text-sky" />
                    <span className="block text-micro text-haze">{t('tracking.readyShort')}</span>
                  </span>
                </span>
                <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-small text-haze">
                  <Pair label={t('tracking.col.workload')} value={`${row.employee.workload}%`} warn={isOverloaded(row.employee)} />
                  <Pair label={t('tracking.col.growth')} value={`+${row.growth.toFixed(2)}`} />
                  {showCompletion ? (
                    <Pair label={t('tracking.col.completion')} value={`${(row.completion.rate * 100).toFixed(0)}%`} />
                  ) : null}
                  {showEngagement ? (
                    <Pair label={t('tracking.col.engagement')} value={`${(row.engagement.rate * 100).toFixed(0)}%`} />
                  ) : null}
                  {row.lowOutcomeCount > 0 ? (
                    <Pair
                      label={t('tracking.col.lowOutcome')}
                      value={t('tracking.lowOutcomeCount', { count: row.lowOutcomeCount })}
                      warn
                    />
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {short ? (
          <Button className="mt-4 w-full" onClick={showAll}>
            <NumericText>{t('common.showPeople', { count: rollup.rows.length })}</NumericText>
          </Button>
        ) : null}

        <div className="mt-4 hidden @4xl:block">
          <table className="w-full text-left text-small">
            <thead>
              <tr className="border-b border-line-strong align-bottom">
                <th scope="col" className="py-3 font-semibold">{t('tracking.col.name')}</th>
                <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('term.readiness')}</th>
                <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('tracking.col.growth')}</th>
                {showCompletion ? (
                  <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('tracking.col.completion')}</th>
                ) : null}
                {showEngagement ? (
                  <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('tracking.col.engagement')}</th>
                ) : null}
                <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('tracking.col.workload')}</th>
                <th scope="col" className="py-3 pl-5 text-right font-semibold">{t('tracking.col.lowOutcome')}</th>
              </tr>
            </thead>
            <tbody>
              {rollup.rows.map((row) => (
                // The link in the first cell covers the row, so the whole row can be pressed.
                <tr
                  key={row.employee.id}
                  className="relative border-b border-line transition-colors duration-150 hover:bg-panel"
                >
                  <td className="py-3">
                    <Link
                      to={`/tracking?person=${row.employee.id}`}
                      className="flex items-center gap-3 after:absolute after:inset-0"
                    >
                      <Avatar person={row.employee} />
                      <span>
                        <span className="block text-body leading-snug font-semibold">{name(row.employee)}</span>
                        <span className="block leading-snug text-haze">{row.employee.title}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="num py-3 pl-5 text-right text-body font-semibold text-sky">
                    {(row.readiness.score * 100).toFixed(0)}%
                  </td>
                  <td
                    className={cn('num py-3 pl-5 text-right', row.growth < GROWTH_TREND_PER_MONTH && 'text-haze')}
                  >
                    +{row.growth.toFixed(2)}
                  </td>
                  {showCompletion ? (
                    <td className="num py-3 pl-5 text-right">{(row.completion.rate * 100).toFixed(0)}%</td>
                  ) : null}
                  {showEngagement ? (
                    <td className="num py-3 pl-5 text-right">{(row.engagement.rate * 100).toFixed(0)}%</td>
                  ) : null}
                  <td className={cn('num py-3 pl-5 text-right', isOverloaded(row.employee) && 'font-semibold text-warn')}>
                    {row.employee.workload}%
                  </td>
                  <td className="py-3 pl-5 text-right">
                    {row.lowOutcomeCount > 0 ? (
                      <span className="font-semibold text-warn">
                        <NumericText>{t('tracking.lowOutcomeCount', { count: row.lowOutcomeCount })}</NumericText>
                      </span>
                    ) : (
                      <span className="text-haze">–</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Pair({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <span>
      {label} <span className={cn('num font-semibold', warn ? 'text-warn' : 'text-text')}>{value}</span>
    </span>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4">
      <dt className="text-haze">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}

function EvidenceList({ label, items, t }: { label: string; items: string[]; t: TFunction }) {
  return (
    <div className="text-small">
      <h3 className="font-semibold">{label}</h3>
      {items.length === 0 ? (
        <p className="mt-1 text-haze">{t('common.noRecord')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-haze">
          {items.map((item) => (
            <li key={item}>
              <NumericText>{item}</NumericText>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
