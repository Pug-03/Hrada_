import { ChevronDown, Info } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'

import { SkillRadarChart } from '@/components/charts/LazyCharts'
import type { DeniedState } from '@/components/DeniedState'
import { SkillGrowth } from '@/components/SkillGrowth'
import { SkillLevelLegend } from '@/components/SkillLevelLegend'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Figure, Figures } from '@/components/ui/Figure'
import { LevelBar } from '@/components/ui/LevelBar'
import { NumericText } from '@/components/ui/NumericText'
import { Num } from '@/components/ui/Num'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { ScoreBreakdown } from '@/components/ui/Explain'
import { WorkloadBreakdown } from '@/components/ui/WorkloadBreakdown'
import { EMPLOYEES } from '@/data/employees'
import { bandFor, skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { secondaryName, useI18n, useMessage, useName, useText } from '@/lib/i18n'
import {
  canOpen,
  canViewPerformance,
  canViewWorkload,
  visibleEmployees,
  type Session,
} from '@/lib/permissions'
import {
  calcPromotionReadiness,
  calcSkillGap,
  classifyTalent,
  radarAxes,
  targetRoleOf,
  isOverloaded,
} from '@/lib/scoring'
import { useSession } from '@/store/session'

const strongest = (employee: Employee) =>
  [...employee.skills].sort((a, b) => b.level - a.level)[0].skillId

/** Someone's best skill can still be the one their next role needs more of. */
function summaryKey(employee: Employee, missing: { skillId: SkillId }[]) {
  if (missing.length === 0) return 'profile.summary.ready' as const
  return missing[0].skillId === strongest(employee)
    ? ('profile.summary.gapInBest' as const)
    : ('profile.summary.gap' as const)
}

/** One person: what they are good at first, then the evidence behind it. */
export default function EmployeeProfile() {
  const { id = '' } = useParams()
  const session = useSession() as unknown as Session
  const { t, locale } = useI18n()
  const name = useName()
  const text = useText()
  const renderMsg = useMessage()
  const [legendOpen, setLegendOpen] = useState(false)
  const [readinessOpen, setReadinessOpen] = useState(false)

  const employee = EMPLOYEES.find((e) => e.id === id)
  const allowed = visibleEmployees(session).some((e) => e.id === id)

  const gap = useMemo(
    () => (employee ? calcSkillGap(employee, targetRoleOf(employee)) : null),
    [employee],
  )
  const readiness = useMemo(() => (employee ? calcPromotionReadiness(employee) : null), [employee])
  const talent = useMemo(() => (employee ? classifyTalent(employee) : null), [employee])

  if (!employee) return <Navigate to="/employees" replace />
  if (!allowed) {
    const state: DeniedState = {
      screen: 'employees',
      attempted: `/employees/${id}`,
      suffixKey: 'profile.denied',
    }
    return <Navigate to="/not-authorized" replace state={state} />
  }

  const role = targetRoleOf(employee)
  const requiredById = new Map(role.requiredSkills.map((r) => [r.skillId, r.level]))
  const shortfall = (s: { skillId: SkillId; level: number }) => {
    const required = requiredById.get(s.skillId)
    return required === undefined ? -Infinity : required - s.level
  }
  const sortedSkills = [...employee.skills].sort(
    (a, b) => shortfall(b) - shortfall(a) || b.level - a.level,
  )
  const radarData = radarAxes(employee, role).map((axis) => ({
    skill: skillName(axis.skillId),
    level: axis.level,
    required: axis.required,
  }))

  return (
    <div className="space-y-12">
      <header className="pt-2">
        <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center @2xl:gap-6">
          <Avatar person={employee} size="lg" travels />
          <div className="min-w-0">
            <h1 className="text-display leading-[1.2] font-medium tracking-[-0.01em]">{name(employee)}</h1>
            <p className="mt-1 text-body text-haze">
              {employee.title} · {employee.department} · {t(`employment.${employee.employmentType}`)} · {secondaryName(employee, locale)}
            </p>
          </div>
        </div>
        {readiness ? (
          <p className="mt-7 max-w-3xl text-section leading-relaxed font-medium">
            <NumericText>
              {t(summaryKey(employee, readiness.missingSkills), {
                best: skillName(strongest(employee)),
                role: role.title,
                gap: readiness.missingSkills[0]?.skillName ?? '',
                percent: Math.round(readiness.score * 100),
              })}
            </NumericText>
          </p>
        ) : null}
        {canOpen(session, 'learning') ? (
          <ButtonLink to={`/learning?person=${employee.id}`} variant="primary" className="mt-6 min-h-12 px-6 text-body">
            {t('insight.growth.action')}
          </ButtonLink>
        ) : null}
      </header>

      <Figures>
        {readiness ? (
          <Figure
            label={t('term.readiness')}
            value={<Num value={readiness.score * 100} suffix="%" />}
            note={
              <button
                onClick={() => setReadinessOpen(true)}
                className="min-h-11 rounded-lg font-semibold text-sky hover:underline"
              >
                {t('profile.readiness.how')}
              </button>
            }
          />
        ) : null}
        {canViewPerformance(session, employee.id) ? (
          <Figure
            label={t('tracking.kpiTotal')}
            value={<Num value={employee.performance} decimals={1} />}
            note={t('common.outOfFive')}
          />
        ) : null}
        {canViewWorkload(session, employee.id) ? (
          <Figure
            label={t('tracking.col.workload')}
            value={<Num value={employee.workload} suffix="%" className={isOverloaded(employee) ? 'text-warn' : undefined} />}
            note={isOverloaded(employee) ? t('profile.workload.high') : undefined}
          />
        ) : null}
        {talent ? (
          <Figure
            label={t('team.panel.talent')}
            value={
              <span className="block pt-1 text-section leading-snug">
                {talent.qualified ? t(`talent.type.${talent.type}`) : t('employees.unclassified')}
                {talent.qualified ? (
                  <span className="mt-0.5 block text-small font-normal text-haze">{t(`talent.short.${talent.type}`)}</span>
                ) : null}
              </span>
            }
            note={renderMsg(talent.reason)}
          />
        ) : null}
      </Figures>

      <div className="ruled grid grid-cols-1 @4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader
            title={t('profile.skills.title')}
            hint={t('profile.skills.hint')}
            right={
              <Button variant="ghost" icon={<Info size={18} aria-hidden />} onClick={() => setLegendOpen(true)}>
                {t('scale.name')}
              </Button>
            }
          />
          <ul className="divide-y divide-line pb-4">
            {sortedSkills.map((skill, i) => {
              const required = requiredById.get(skill.skillId)
              return (
                <li key={skill.skillId} data-guide={i === 0 ? 2 : undefined}>
                  <details className="group">
                    <summary className="block rounded-lg py-4">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-body font-semibold">
                          {skillName(skill.skillId)}
                          <span className="ml-2 text-small font-normal text-haze">{t(`bandName.${bandFor(skill.level).name}`)}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-small">
                          <span className="num text-body font-semibold">{skill.level.toFixed(1)}</span>
                          {required !== undefined ? (
                            <span className="text-haze">
                              <NumericText>{t('level.target', { level: required.toFixed(1) })}</NumericText>
                            </span>
                          ) : null}
                          <ChevronDown
                            size={18}
                            aria-hidden
                            className="text-haze transition-[rotate] duration-200 ease-out group-open:rotate-180"
                          />
                        </span>
                      </span>
                      <LevelBar level={skill.level} required={required} className="mt-3" />
                    </summary>
                    {skill.evidence.length === 0 ? (
                      <p className="pb-5 text-small text-haze"><NumericText>{t('profile.skills.noEvidence')}</NumericText></p>
                    ) : (
                      <ul className="space-y-3 pb-5">
                        {skill.evidence.map((evidence, n) => (
                          <li key={n} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-small">
                            <Badge tone="muted">{t(`evidence.${evidence.kind}`)}</Badge>
                            <span className="min-w-0 flex-1 basis-52">
                              <NumericText>{text(evidence.detail)}</NumericText> <span className="num text-haze">{evidence.year}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                </li>
              )
            })}
          </ul>
        </Card>

        <div className="space-y-10">
          <Card>
            <CardHeader title={t('profile.radar.title')} hint={t('profile.radar.hint', { role: role.title })} />
            <div className="px-2">
              <SkillRadarChart
                data={radarData}
                currentLabel={t('profile.radar.current')}
                targetLabel={t('profile.radar.target')}
              />
            </div>
            <div className="pb-6">
              {readiness && readiness.missingSkills.length > 0 ? (
                <>
                  <h3 className="text-small font-semibold">{t('profile.readiness.missing')}</h3>
                  <ul className="mt-2 space-y-2">
                    {readiness.missingSkills.map((item) => (
                      <li key={item.skillId} className="flex items-baseline justify-between gap-3 text-small">
                        <span>{item.skillName}</span>
                        <span className="num text-warn">
                          {item.current.toFixed(1)} → {item.required.toFixed(1)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-small">{t('profile.readiness.complete')}</p>
              )}
            </div>
          </Card>

          {canViewWorkload(session, employee.id) && employee.activeWork ? (
            <Card>
              <CardHeader
                title={t('profile.workload.title')}
                hint={t('profile.workload.hint', { workload: employee.workload })}
              />
              <div className="pb-6">
                <WorkloadBreakdown items={employee.activeWork} />
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader title={t('profile.growth.title')} hint={t('profile.growth.hint')} />
        <div className="pb-6">
          <SkillGrowth employee={employee} />
        </div>
      </Card>

      <SlidePanel
        open={legendOpen}
        onClose={() => setLegendOpen(false)}
        title={t('term.levelScale')}
        subtitle={t('profile.scale.subtitle')}
      >
        <SkillLevelLegend />
      </SlidePanel>

      <SlidePanel
        open={readinessOpen}
        onClose={() => setReadinessOpen(false)}
        title={t('term.readiness')}
        subtitle={`${name(employee)} → ${role.title}`}
      >
        {readiness ? (
          <>
            <ScoreBreakdown
              components={readiness.components}
              total={readiness.score * 100}
              totalLabel={t('term.readiness')}
            />
            <div className="mt-5 rounded-field bg-panel-raised p-5">
              <p className="text-micro text-haze">{t('profile.readiness.roleNeeds')}</p>
              <p className="mt-1 text-small leading-relaxed">
                <NumericText>{text(role.rationale)}</NumericText>
              </p>
              <ul className="mt-3 space-y-1.5">
                {gap?.gaps.map((item) => (
                  <li key={item.skillId} className="flex items-baseline justify-between gap-3 text-small">
                    <span className={item.gap > 0 ? '' : 'text-haze'}>{item.skillName}</span>
                    <span className="num">
                      <span className={item.gap > 0 ? 'text-warn' : 'text-sky'}>
                        {item.current.toFixed(1)}
                      </span>
                      <span className="text-haze"> / {item.required.toFixed(1)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-small text-haze">
              {t('profile.readiness.caveat')}
            </p>
          </>
        ) : null}
      </SlidePanel>
    </div>
  )
}
