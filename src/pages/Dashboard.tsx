import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { SkillMap } from '@/components/SkillMap'
import { ButtonLink } from '@/components/ui/Button'
import { Meter } from '@/components/ui/Meter'
import { Num } from '@/components/ui/Num'
import { NumericText } from '@/components/ui/NumericText'
import { SKILLS } from '@/data/skills'
import type { SkillId } from '@/data/types'
import { keepTogether, useI18n, useName } from '@/lib/i18n'
import { renderInsight } from '@/lib/i18n/insights'
import { canOpen, canOpenPath, insightScope, visibleEmployees, type Session } from '@/lib/permissions'
import {
  calcWorkforceHealth,
  generateInsights,
  OWNERSHIP_BAR,
  personToGrow,
  skillCoverageByDepartment,
  type Insight,
} from '@/lib/scoring'
import { useSession } from '@/store/session'

const skillOf = (insight?: Insight): SkillId | null =>
  insight && 'skillId' in insight.payload ? insight.payload.skillId : null

/**
 * Opens on the one thing to deal with first, as a sentence. The map under it
 * shows the same finding as people, and then the rest follows in order of
 * urgency. A manager sees the same screen for their own team.
 */
export default function Dashboard() {
  const session = useSession() as unknown as Session
  const { t, locale } = useI18n()
  const name = useName()
  const [params, setParams] = useSearchParams()
  const employees = useMemo(() => visibleEmployees(session), [session])
  const scope = insightScope(session)

  const health = useMemo(() => calcWorkforceHealth(employees), [employees])
  const coverage = useMemo(() => skillCoverageByDepartment(employees), [employees])
  const insights = useMemo(() => generateInsights(employees), [employees])

  const [lead, ...rest] = insights
  const rendered = lead ? renderInsight(lead, t, locale) : null
  const leadSkill = skillOf(lead)
  // Hiring is one answer to a missing skill. Growing whoever is closest is the other.
  const closest =
    leadSkill && lead.kind === 'critical-skill-gap'
      ? personToGrow(leadSkill, employees)
      : undefined

  // Pointing at the plan button rings that person on the map.
  const [pointing, setPointing] = useState(false)
  const asked = params.get('skill')
  const skill =
    asked === 'all' ? null : ((SKILLS.find((s) => s.id === asked)?.id as SkillId | undefined) ?? leadSkill)

  const kpis = [
    {
      label: t('dashboard.kpi.employees'),
      value: health.headcount,
      explain: t(scope === 'team' ? 'dashboard.kpi.employees.explainTeam' : 'dashboard.kpi.employees.explainOrg'),
    },
    {
      label: t('dashboard.kpi.coverage'),
      value: health.skillCoverage * 100,
      suffix: '%',
      explain: t('dashboard.kpi.coverage.explain', {
        covered: health.coveredSkills.length,
        total: health.demand.length,
      }),
    },
    {
      label: t('dashboard.kpi.critical'),
      value: health.criticalSkillGaps.length,
      explain: t(scope === 'team' ? 'dashboard.kpi.critical.explainTeam' : 'dashboard.kpi.critical.explain'),
    },
    {
      label: t('dashboard.kpi.atRisk'),
      value: health.atRiskSkills.length,
      explain: t(scope === 'team' ? 'dashboard.kpi.atRisk.explainTeam' : 'dashboard.kpi.atRisk.explain', {
        bar: OWNERSHIP_BAR.toFixed(1),
      }),
      note: t('dashboard.kpi.atRisk.urgent', { count: health.atRiskSkills.filter((s) => s.urgent).length }),
    },
    {
      label: t('dashboard.kpi.highPotential'),
      value: health.highPotential.length,
      explain: t('dashboard.kpi.highPotential.explain'),
    },
    {
      label: t('dashboard.kpi.mobility'),
      value: health.internalMobilityRate * 100,
      suffix: '%',
      explain: t('dashboard.kpi.mobility.explain'),
    },
  ]

  return (
    <div className="space-y-16">
      <section className="space-y-8">
        <div className="max-w-4xl pt-2 @3xl:pt-6">
          <h1 className="text-display leading-[1.2] font-medium tracking-[-0.01em]">
            {rendered ? <NumericText>{keepTogether(rendered.title)}</NumericText> : t('dashboard.insights.empty')}
          </h1>
          {rendered ? (
            <p className="mt-4 max-w-2xl text-body text-haze">
              <NumericText>{rendered.computedFrom}</NumericText>
            </p>
          ) : null}
          {lead && rendered ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {/* Growing someone comes first: no applicant has the missing skill at the level needed either. */}
              {closest && canOpen(session, 'learning') ? (
                <ButtonLink
                  variant="primary"
                  to={`/learning?person=${closest.id}&skill=${leadSkill}`}
                  className="min-h-12 px-6 text-body"
                  onPointerEnter={() => setPointing(true)}
                  onPointerLeave={() => setPointing(false)}
                  onFocus={() => setPointing(true)}
                  onBlur={() => setPointing(false)}
                >
                  {keepTogether(t('ask.link.plan', { name: name(closest) }))}
                </ButtonLink>
              ) : null}
              <ButtonLink
                variant={closest && canOpen(session, 'learning') ? undefined : 'primary'}
                to={canOpenPath(session, lead.to) ? lead.to : '/insights'}
                className="min-h-12 px-6 text-body"
              >
                {canOpenPath(session, lead.to) ? rendered.actionLabel : t('ask.link.insights')}
              </ButtonLink>
            </div>
          ) : null}
        </div>

        <div data-guide="1" className="scroll-mt-20">
          <SkillMap
            employees={employees}
            skill={skill}
            spotlight={pointing && skill === leadSkill ? closest?.id : null}
            onSkill={(next) => setParams({ skill: next ?? 'all' }, { replace: true, preventScrollReset: true })}
          />
        </div>
      </section>

      {rest.length ? (
        <section aria-labelledby="others">
          <div className="flex items-center justify-between gap-4">
            <h2 id="others" className="text-title font-semibold">
              {t('dashboard.others')}
            </h2>
            <Link
              to="/insights"
              className="inline-flex min-h-11 shrink-0 items-center rounded-lg text-small font-semibold text-sky hover:underline"
            >
              {t('common.viewAll')}
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {rest.slice(0, 4).map((insight) => {
              const row = renderInsight(insight, t, locale)
              return (
                <li key={insight.id}>
                  <Link
                    to={canOpenPath(session, insight.to) ? insight.to : '/insights'}
                    className="group flex items-center gap-4 py-5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-section leading-snug font-semibold transition-colors duration-150 group-hover:text-sky">
                        <NumericText>{row.title}</NumericText>
                      </span>
                      <span className="mt-1 block text-small text-haze">
                        <NumericText>{row.computedFrom}</NumericText>
                      </span>
                    </span>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-panel-raised transition-[background-color,color,translate] duration-200 ease-out group-hover:translate-x-1 group-hover:bg-signal group-hover:text-on-signal">
                      <ArrowRight size={18} aria-hidden />
                      <span className="sr-only">{row.actionLabel}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="numbers">
        <h2 id="numbers" className="text-title font-semibold">
          {t(scope === 'team' ? 'dashboard.numbersTeam' : 'dashboard.numbers')}
        </h2>
        <p className="mt-1 text-small text-haze">
          {scope === 'team'
            ? t('common.scopeTeam', { department: session.managerDepartment ?? '' })
            : t('common.scopeOrg')}
        </p>
        <dl className="ruled mt-8 grid [--rule-row:3rem] @lg:grid-cols-2 @4xl:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col border-t border-line-strong pt-4">
              <dt className="order-2 mt-2 text-body font-semibold">
                <NumericText>{kpi.label}</NumericText>
                {kpi.note ? (
                  <span className="ml-2 font-semibold text-warn">
                    <NumericText>{kpi.note}</NumericText>
                  </span>
                ) : null}
              </dt>
              <dd className="order-1">
                <Num
                  value={kpi.value}
                  suffix={kpi.suffix}
                  className="text-[4rem] leading-none tracking-[-0.03em]"
                />
              </dd>
              <dd className="order-3 mt-1 text-small text-haze">
                <NumericText>{kpi.explain}</NumericText>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="coverage" className="border-t border-line-strong pt-6 @2xl:pt-8">
        <h2 id="coverage" className="text-title leading-tight font-semibold">
          {t('dashboard.coverage.title')}
        </h2>
        <p className="mt-2 max-w-2xl text-small text-haze"><NumericText>{t('dashboard.coverage.hint')}</NumericText></p>
        <ul className="mt-6 space-y-1">
          {[...coverage]
            .sort((a, b) => b.coverage - a.coverage)
            .map((row) => (
              <li key={row.department}>
                <Link
                  to={`/employees?department=${row.department}`}
                  className="-mx-3 grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-field px-3 py-3 transition-colors duration-150 hover:bg-panel-raised @2xl:grid-cols-[9rem_1fr_auto]"
                >
                  <span className="text-body font-semibold">{row.department}</span>
                  <Meter value={row.coverage} className="@max-2xl:order-3 @max-2xl:col-span-2" />
                  <span className="num text-right text-small">
                    {t('common.of', { done: row.coveredCount, total: row.demandCount })}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  )
}
