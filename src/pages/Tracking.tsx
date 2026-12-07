import { PageHeader } from '@/components/PageHeader'
import { useMemo, useState } from 'react'

import { SkillHistoryLineChart } from '@/components/charts/LazyCharts'
import { EmployeePicker } from '@/components/EmployeePicker'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader } from '@/components/ui/Card'
import { NumericText } from '@/components/ui/NumericText'
import { Num } from '@/components/ui/Num'
import { Tooltip } from '@/components/ui/Tooltip'
import { HISTORY_MONTHS } from '@/data/employees'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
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
  GROWTH_TREND_PER_MONTH,
  learningOutcomes,
  summariseTeam,
  targetRoleOf,
} from '@/lib/scoring'
import { seriesPalette } from '@/lib/theme'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

type Mode = 'individual' | 'team'

/**
 * §11 Screen 7, carrying the full §10.11 KPI set. Where a metric genuinely
 * cannot be computed from this dataset — Time to Competency for a gap that is
 * still open — the screen says so instead of printing a number that would be
 * invented.
 */
export default function Tracking() {
  const session = useSession() as unknown as Session
  const isGuest = useSession((state) => state.isGuest)
  const { t } = useI18n()
  const employees = useMemo(() => visibleEmployees(session), [session])
  const [mode, setMode] = useState<Mode>(employees.length > 1 ? 'team' : 'individual')
  const [selectedId, setSelectedId] = useState(employees[0]?.id ?? '')
  const employee = employees.find((e) => e.id === selectedId) ?? employees[0]

  if (!employee) return <p className="text-small text-haze">{t('tracking.noData')}</p>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageHeader
            title={t('nav.tracking')}
            feature="Tracking"
            summary={t('tracking.hint')}
          />
        </div>
        <div className="flex items-center gap-2">
          {employees.length > 1 ? (
            <div className="flex rounded-full bg-panel p-1">
              {(['individual', 'team'] as Mode[]).map((option) => (
                <button
                  key={option}
                  onClick={() => setMode(option)}
                  className={`pointer-coarse:min-h-11 rounded-full px-4 py-1.5 text-small font-semibold transition-colors duration-150 ${
                    mode === option ? 'bg-lime text-on-lime' : 'text-haze hover:text-text'
                  }`}
                >
                  {option === 'individual' ? t('tracking.individual') : t('tracking.team')}
                </button>
              ))}
            </div>
          ) : null}
          {mode === 'individual' ? (
            <EmployeePicker employees={employees} value={employee.id} onChange={setSelectedId} />
          ) : null}
        </div>
      </div>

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

  const completion = calcSkillCompletionRate(employee, completedByEmployee[employee.id] ?? [])
  const engagement = calcEngagementInDevelopmentPlan(employee, startedByEmployee[employee.id] ?? [])
  const timeToCompetency = calcTimeToCompetency(employee)
  const satisfaction = calcManagerSatisfaction(employee)
  const readiness = calcPromotionReadiness(employee)
  const gap = calcSkillGap(employee, targetRoleOf(employee))
  const outcomes = learningOutcomes(employee)
  const growth = avgMonthlyGrowth(employee)

  const tracked = Object.keys(employee.skillHistory) as SkillId[]
  const palette = seriesPalette
  const chartData = HISTORY_MONTHS.map((month) => {
    const row: Record<string, number | string> = { month: month.slice(5) }
    for (const skillId of tracked) {
      const point = employee.skillHistory[skillId]?.find((p) => p.month === month)
      if (point) row[skillId] = point.level
    }
    return row
  })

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
    <>
      <Card tone="flat">
        <CardHeader
          title={t('tracking.growthTitle')}
          hint={
            <NumericText>
              {t('tracking.growthHint', { name: name(employee), rate: `+${growth.toFixed(2)}` })}
            </NumericText>
          }
        />
        <div className="px-3 pb-4">
          <SkillHistoryLineChart
            data={chartData}
            series={tracked.map((skillId, i) => ({
              key: skillId,
              name: skillName(skillId),
              color: palette[i % palette.length],
            }))}
          />
        </div>
      </Card>

      <Card tone="flat">
        <CardHeader title={t('tracking.impactTitle')} hint={t('tracking.impactHint')} />
        <div className="grid gap-3 px-5 pb-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            label={t('learning.completionRate')}
            value={completion.rate * 100}
            suffix="%"
            note={t('tracking.completionNote', {
              completed: completion.completed,
              assigned: completion.assigned,
            })}
          />
          <Kpi
            label={t('tracking.engagement')}
            value={engagement.rate * 100}
            suffix="%"
            note={t('tracking.engagementNote', {
              started: engagement.started,
              assigned: engagement.assigned,
            })}
          />
          <div className="rounded-2xl bg-panel-raised px-3.5 py-3">
            <p className="text-micro text-haze">{t('tracking.timeToCompetency')}</p>
            {timeToCompetency.averageMonths === null ? (
              <>
                <p className="mt-1 text-section text-haze">{t('tracking.notMeasurable')}</p>
                <p className="mt-1 text-micro leading-relaxed text-haze">
                  {t('tracking.notMeasurableNote')}
                </p>
              </>
            ) : (
              <>
                <Num
                  value={timeToCompetency.averageMonths}
                  decimals={1}
                  suffix={` ${t('common.monthsUnit')}`}
                  className="mt-1 text-section text-sky"
                />
                <p className="mt-1 text-micro leading-relaxed text-haze">
                  {timeToCompetency.perSkill
                    .map((r) => t('tracking.perSkillMonths', { skill: r.skillName, months: r.months }))
                    .join(' · ')}
                </p>
              </>
            )}
          </div>
          <Tooltip content={<NumericText>{renderMsg(satisfaction.basis)}</NumericText>}>
            <div className="w-full rounded-2xl bg-panel-raised px-3.5 py-3 text-left">
              <p className="text-micro text-haze">{t('tracking.managerSatisfaction')}</p>
              <Num value={satisfaction.score * 100} suffix="%" className="mt-1 text-section text-sky" />
              <p className="mt-1 text-micro leading-relaxed text-haze">
                <NumericText>{renderMsg(satisfaction.basis)}</NumericText>
              </p>
            </div>
          </Tooltip>
        </div>

        <div className="border-t border-line/70 px-5 py-4">
          <p className="text-micro text-haze">{t('tracking.improvement')}</p>
          <ul className="mt-2 space-y-1.5 text-small">
            {outcomes.length === 0 ? (
              <li className="text-haze">{t('learning.noHistory')}</li>
            ) : (
              outcomes.map(({ record, outcome }) => (
                <li key={record.title} className="flex flex-wrap items-baseline justify-between gap-2">
                  <span>
                    {record.title} <span className="text-haze">· {skillName(record.targetSkill)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num text-haze">
                      {outcome.before.toFixed(2)} → {outcome.after.toFixed(2)}
                    </span>
                    <Badge tone={outcome.lowOutcomeFlag ? 'warn' : 'sky'}>
                      {outcome.lowOutcomeFlag ? t('tracking.notLanded') : t('tracking.landed')}{' '}
                      {outcome.delta >= 0 ? '+' : ''}
                      <span className="num">{outcome.delta.toFixed(2)}</span>
                    </Badge>
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card tone="flat">
          <CardHeader title={t('term.performance')} hint={t('tracking.performanceHint')} />
          <div className="space-y-4 px-5 pb-4">
            {canViewPerformance(session, employee.id) ? (
              <div className="flex items-baseline justify-between">
                <span className="text-small">{t('tracking.kpiTotal')}</span>
                <Num value={employee.performance} decimals={1} suffix=" / 5.0" className="text-section text-sky" />
              </div>
            ) : null}

            <EvidenceList
              label={t('tracking.projectOutcome')}
              items={employee.projects.map((p) => `${p.name} — ${p.role} (${p.year})`)}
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

        <Card tone="flat">
          <CardHeader title={t('tracking.careerTitle')} hint={t('tracking.careerHint')} />
          <div className="space-y-3 px-5 pb-4 text-small">
            <Row label={t('tracking.careerGoal')} value={readiness.roleTitle} />
            <Row
              label={t('term.readiness')}
              value={<span className="num text-sky">{(readiness.score * 100).toFixed(0)}%</span>}
            />
            <Row
              label={t('tracking.gapReduction')}
              value={
                <span className="num">
                  <NumericText>
                    {t('tracking.gapPassed', { met: gap.metCount, total: gap.requiredCount })}
                  </NumericText>
                </span>
              }
            />
            <Row label={t('term.mobility')} value={<InternalMobilityValue employeeId={employee.id} />} />
            <Row
              label={t('tracking.roleChanges')}
              value={
                <span className="text-haze">
                  <NumericText>
                    {t('tracking.roleTenure', {
                      years: employee.yearsInRole,
                      total: employee.yearsExperience,
                    })}
                  </NumericText>
                </span>
              }
            />
            <div className="border-t border-line/70 pt-3">
              <p className="text-micro text-haze">{t('tracking.stillMissing')}</p>
              <ul className="mt-1.5 space-y-1">
                {readiness.missingSkills.length === 0 ? (
                  <li className="text-haze">{t('tracking.allMet')}</li>
                ) : (
                  readiness.missingSkills.map((item) => (
                    <li key={item.skillId} className="flex justify-between gap-3">
                      <span>{item.skillName}</span>
                      <span className="num text-warn">
                        {item.current.toFixed(1)} / {item.required.toFixed(1)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </>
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
  const rollup = summariseTeam(employees, { completed, started })
  // A column that is zero for everyone says nothing yet; it appears once learning starts.
  const showCompletion = rollup.rows.some((row) => row.completion.rate > 0)
  const showEngagement = rollup.rows.some((row) => row.engagement.rate > 0)

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label={t('dashboard.kpi.coverage')}
          value={rollup.skillCoverage * 100}
          suffix="%"
          note={t('tracking.coverageNote', { covered: rollup.coveredCount, total: rollup.demandCount })}
        />
        <Kpi
          label={t('tracking.avgReadiness')}
          value={rollup.averageReadiness * 100}
          suffix="%"
          note={t('tracking.highPotentialNote', { count: rollup.highPotentialCount })}
        />
        <Kpi
          label={t('tracking.avgCompletion')}
          value={rollup.averageCompletionRate * 100}
          suffix="%"
          note={t('tracking.avgCompletionNote')}
        />
        <Kpi
          label={t('tracking.mobilityRate')}
          value={rollup.internalMobilityRate * 100}
          suffix="%"
          note={t('tracking.mobilityNote', { count: rollup.mobileCount })}
        />
      </div>

      <Card tone="flat">
        <CardHeader title={t('tracking.perPerson')} hint={t('tracking.perPersonHint')} />
        <ul className="space-y-2 px-4 pb-4 lg:hidden">
          {rollup.rows.map((row) => (
            <li key={row.employee.id} className="rounded-2xl bg-panel-raised p-3">
              <p className="text-body">{name(row.employee)}</p>
              <p className="text-micro text-haze">{row.employee.title}</p>
              <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-small">
                <dt className="text-haze">{t('term.readiness')}</dt>
                <dd className="num text-right text-sky">{(row.readiness.score * 100).toFixed(0)}%</dd>
                {showCompletion ? (
                  <>
                    <dt className="text-haze">{t('tracking.col.completion')}</dt>
                    <dd className="num text-right">{(row.completion.rate * 100).toFixed(0)}%</dd>
                  </>
                ) : null}
                <dt className="text-haze">{t('tracking.col.growth')}</dt>
                <dd className="num text-right">+{row.growth.toFixed(2)}</dd>
                {showEngagement ? (
                  <>
                    <dt className="text-haze">{t('tracking.col.engagement')}</dt>
                    <dd className="num text-right">{(row.engagement.rate * 100).toFixed(0)}%</dd>
                  </>
                ) : null}
                <dt className="text-haze">{t('tracking.col.lowOutcome')}</dt>
                <dd className="text-right">
                  <NumericText>
                    {row.lowOutcomeCount > 0 ? t('tracking.lowOutcomeCount', { count: row.lowOutcomeCount }) : '—'}
                  </NumericText>
                </dd>
                <dt className="text-haze">{t('tracking.col.workload')}</dt>
                <dd className={`num text-right ${row.employee.workload > 85 ? 'text-warn' : ''}`}>
                  {row.employee.workload}%
                </dd>
              </dl>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto px-5 pb-4 lg:block">
          <table className="w-full min-w-180 text-left text-body">
            <thead>
              <tr className="text-micro text-haze">
                <th scope="col" className="pb-3 font-semibold">{t('tracking.col.name')}</th>
                <th scope="col" className="pb-3 pl-3 text-right font-semibold">{t('term.readiness')}</th>
                <th scope="col" className="pb-3 pl-3 text-right font-semibold">{t('tracking.col.growth')}</th>
                {showCompletion ? (
                  <th scope="col" className="pb-3 pl-3 text-right font-semibold">{t('tracking.col.completion')}</th>
                ) : null}
                {showEngagement ? (
                  <th scope="col" className="pb-3 pl-3 text-right font-semibold">{t('tracking.col.engagement')}</th>
                ) : null}
                <th scope="col" className="pb-3 pl-3 text-right font-semibold">{t('tracking.col.workload')}</th>
                <th scope="col" className="pb-3 pl-3 font-semibold">{t('tracking.col.lowOutcome')}</th>
              </tr>
            </thead>
            <tbody>
              {rollup.rows.map((row) => (
                <tr key={row.employee.id} className="border-t border-line/60 hover:bg-panel-raised/60">
                  <td className="py-3 pr-3 font-semibold">
                    {name(row.employee)}
                    <span className="block text-micro font-normal text-haze">{row.employee.title}</span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <span className="num text-sky">{(row.readiness.score * 100).toFixed(0)}%</span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <span className={`num ${row.growth >= GROWTH_TREND_PER_MONTH ? 'text-sky' : 'text-haze'}`}>
                      +{row.growth.toFixed(2)}
                    </span>
                  </td>
                  {showCompletion ? (
                    <td className="py-3 pl-3 text-right">
                      <span className="num">{(row.completion.rate * 100).toFixed(0)}%</span>
                    </td>
                  ) : null}
                  {showEngagement ? (
                    <td className="py-3 pl-3 text-right">
                      <span className="num">{(row.engagement.rate * 100).toFixed(0)}%</span>
                    </td>
                  ) : null}
                  <td className="py-3 pl-3 text-right">
                    <span className={`num ${row.employee.workload > 85 ? 'text-warn' : ''}`}>
                      {row.employee.workload}%
                    </span>
                  </td>
                  <td className="py-3 pl-3">
                    {row.lowOutcomeCount > 0 ? (
                      <Badge tone="warn">
                        <NumericText>{t('tracking.lowOutcomeCount', { count: row.lowOutcomeCount })}</NumericText>
                      </Badge>
                    ) : (
                      <span className="text-haze">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function Kpi({
  label,
  value,
  suffix,
  note,
}: {
  label: string
  value: number
  suffix?: string
  note: string
}) {
  return (
    <div className="rounded-2xl bg-panel-raised px-4 py-4">
      <p className="text-small font-semibold">
        <NumericText>{label}</NumericText>
      </p>
      <Num value={value} decimals={0} suffix={suffix} className="mt-1 block text-title leading-[1.15] text-sky" />
      <p className="mt-1 text-micro leading-relaxed text-haze">
        <NumericText>{note}</NumericText>
      </p>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <span className="text-haze">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  )
}

function EvidenceList({ label, items, t }: { label: string; items: string[]; t: TFunction }) {
  return (
    <div>
      <p className="text-micro text-haze">{label}</p>
      {items.length === 0 ? (
        <p className="mt-1 text-small text-haze">{t('common.noRecord')}</p>
      ) : (
        <ul className="mt-1 space-y-1 text-small">
          {items.map((item) => (
            <li key={item} className="leading-relaxed">
              · {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
