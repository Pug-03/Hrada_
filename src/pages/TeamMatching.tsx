import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Check, Minus, Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { PageHeader } from '@/components/PageHeader'
import { Avatar, carryAvatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Choice, Choices } from '@/components/ui/Choice'
import { ScoreBreakdown } from '@/components/ui/Explain'
import { Num } from '@/components/ui/Num'
import { NumericText } from '@/components/ui/NumericText'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { EMPLOYEES } from '@/data/employees'
import { JOBS } from '@/data/jobs'
import { PROJECTS } from '@/data/projects'
import { skillName } from '@/data/skills'
import type { Employee, SkillId } from '@/data/types'
import { cn } from '@/lib/cn'
import { useI18n, useMessage, useName, useText } from '@/lib/i18n'
import { canOpen, canViewEmployee, canViewPerformance, visibleEmployees, type Session } from '@/lib/permissions'
import { isOverloaded, personToGrow, requirementCovered, selectTeam, skillLevelOf, type TeamMember } from '@/lib/scoring'
import { motion as motionTokens } from '@/lib/theme'
import { useSession } from '@/store/session'

const strongestIn = (people: Employee[], skill: SkillId): Employee | undefined =>
  [...people].sort((a, b) => skillLevelOf(b, skill) - skillLevelOf(a, skill))[0]

/**
 * A team for a project, picked by which missing skill each person adds rather
 * than by who scores highest. Proposals draw on the whole company, while a
 * manager can still only open the profiles of their own team.
 */
export default function TeamMatching() {
  const session = useSession() as unknown as Session
  const reduced = useReducedMotion()
  const { t } = useI18n()
  const name = useName()
  const text = useText()
  const renderMsg = useMessage()
  const [params, setParams] = useSearchParams()
  const [explaining, setExplaining] = useState<TeamMember | null>(null)

  const project = PROJECTS.find((p) => p.id === params.get('project')) ?? PROJECTS[0]
  const asked = Number(params.get('size'))
  const teamSize = asked >= 2 && asked <= 6 ? Math.round(asked) : project.teamSize
  const resize = (size: number) => setParams({ project: project.id, size: String(size) }, { replace: true })

  const team = useMemo(() => selectTeam(project, EMPLOYEES, teamSize), [project, teamSize])
  const people = team.members.map((m) => m.employee)

  // The next step for a gap goes to the job asking for that skill, and to the plan of whoever is closest to it.
  const gap = team.teamGaps[0]
  const jobForGap = gap && JOBS.find((j) => j.requiredSkills.some((r) => r.skillId === gap.skillId))
  const visible = visibleEmployees(session)
  const learner = gap && personToGrow(gap.skillId, visible)
  const busy = people.filter((p) => isOverloaded(p) && canViewPerformance(session, p.id))

  /** Who could take an overloaded member's part, and whether they fully can. */
  const backupNote = (member: TeamMember) => {
    const backup = EMPLOYEES.find((e) => e.id === member.backupId)
    if (!backup) return ''
    const short = project.requiredSkills.find(
      (r) => member.covers.includes(r.skillId) && skillLevelOf(backup, r.skillId) < r.level,
    )
    return short
      ? t('team.backupPartly', {
          name: name(backup),
          skill: skillName(short.skillId),
          level: skillLevelOf(backup, short.skillId).toFixed(1),
          needed: short.level.toFixed(1),
        })
      : t('team.backupFull', { name: name(backup) })
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t('nav.teamMatching')} summary={t('team.hint')} />

      <Choices label={t('team.pickProject')}>
        {PROJECTS.map((option) => (
          <Choice
            key={option.id}
            selected={option.id === project.id}
            onSelect={() => setParams({ project: option.id }, { replace: true })}
            title={option.name}
            note={
              <NumericText>
                {t('team.projectMeta', { size: option.teamSize, months: option.durationMonths })}
              </NumericText>
            }
          />
        ))}
      </Choices>

      <section className="on-brand unboxed border-t border-line-strong pt-6 text-on-brand @2xl:pt-8">
        <div className="ruled grid @4xl:grid-cols-2 [--rule-gap:3rem] [--rule-row:2rem]">
          <div>
            <h2 aria-live="polite" className="text-title leading-snug font-semibold">
              <NumericText>
                {t(team.teamGaps.length ? 'ask.team.gap' : 'ask.team', {
                  count: team.members.length,
                  project: project.name,
                  gaps: team.teamGaps.map((g) => g.skillName).join(', '),
                })}
              </NumericText>
            </h2>
            {busy.length ? (
              <p className="mt-3 text-body font-semibold text-amber">
                <NumericText>
                  {t('team.busy', { list: busy.map((p) => `${name(p)} ${p.workload}%`).join(', ') })}
                </NumericText>
              </p>
            ) : null}
            <p className="mt-3 text-body text-brand-muted">{text(project.description)}</p>

            <div className="mt-6 flex items-center gap-4">
              <span className="text-small font-semibold">{t('team.size')}</span>
              <span className="flex items-center gap-1 rounded-full bg-brand-raised p-1">
                <SizeButton label={t('team.sizeDown')} disabled={teamSize <= 2} onClick={() => resize(teamSize - 1)}>
                  <Minus size={18} aria-hidden />
                </SizeButton>
                <Num value={teamSize} className="w-8 text-center text-section" />
                <SizeButton label={t('team.sizeUp')} disabled={teamSize >= 6} onClick={() => resize(teamSize + 1)}>
                  <Plus size={18} aria-hidden />
                </SizeButton>
              </span>
            </div>
            <p className="mt-3 text-small text-brand-muted">
              <NumericText>{t('team.sizeNote')}</NumericText>
            </p>
          </div>

          <div>
            <h3 className="text-small font-semibold">{t('team.requiredSkills')}</h3>
            <ul className="mt-2 divide-y divide-on-brand/20">
              {project.requiredSkills.map((req) => {
                const covered = requirementCovered(team.members, req.skillId, req.level)
                const best = strongestIn(people, req.skillId)
                return (
                  <li key={req.skillId} className="flex items-center gap-4 py-3">
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full',
                        covered ? 'bg-accent text-on-accent' : 'bg-amber text-on-accent',
                      )}
                    >
                      {covered ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />}
                      <span className="sr-only">{covered ? t('team.covered') : t('team.notCovered')}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body leading-snug font-semibold">{skillName(req.skillId)}</span>
                      {best ? (
                        <span className="block text-small text-brand-muted">
                          <NumericText>
                            {t('team.bestIs', { name: name(best), level: skillLevelOf(best, req.skillId).toFixed(1) })}
                          </NumericText>
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-small text-brand-muted">
                      <NumericText>{t('map.need', { level: req.level.toFixed(1) })}</NumericText>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </section>

      {gap ? (
        <section className="flex flex-col gap-5 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-section font-semibold">{t('team.gapsTitle')}</h2>
            <ul className="mt-2 space-y-1 text-body">
              {team.teamGaps.map((item) => (
                <li key={item.skillId}>
                  <NumericText>
                    {t('team.gapItem', {
                      skill: item.skillName,
                      current: item.current.toFixed(1),
                      required: item.required.toFixed(1),
                    })}
                  </NumericText>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-small text-haze">
              {t(canOpen(session, 'recruit') ? 'team.gapsChoice' : 'team.gapsHandOff')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canOpen(session, 'learning') && learner ? (
              <ButtonLink variant="primary" to={`/learning?person=${learner.id}&skill=${gap.skillId}`}>
                {t('ask.link.plan', { name: name(learner) })}
              </ButtonLink>
            ) : null}
            {canOpen(session, 'recruit') ? (
              <ButtonLink to={jobForGap ? `/recruit?job=${jobForGap.id}` : '/recruit'}>{t('team.openRole')}</ButtonLink>
            ) : null}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="members">
        <h2 id="members" className="text-title font-semibold">
          {t('team.members')}
        </h2>
        {team.developingTalentSwap ? (
          <p className="mt-2 max-w-3xl text-small text-haze">
            <NumericText>{renderMsg(team.developingTalentSwap.reason)}</NumericText>
          </p>
        ) : null}

        <ul className="ruled mt-5 grid @3xl:grid-cols-2 [--rule-row:1.25rem]">
          <AnimatePresence initial={false} mode="popLayout">
            {team.members.map((member, index) => {
              const { employee } = member
              const open = canViewEmployee(session, employee.id)
              const personal = canViewPerformance(session, employee.id)
              return (
                <motion.li
                  key={employee.id}
                  data-guide={index === 0 ? 4 : undefined}
                  layout={reduced ? false : 'position'}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={reduced ? { duration: 0.12 } : motionTokens.reorder}
                  className="flex flex-col border-t border-line-strong py-5 @2xl:py-6"
                >
                  <div className="flex items-start gap-3">
                    <Avatar person={employee} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-body leading-snug font-semibold">
                        {open ? (
                          <Link
                            to={`/employees/${employee.id}`}
                            onClick={(e) => carryAvatar(e.currentTarget.closest('li')!)}
                            className="rounded-lg hover:text-sky hover:underline pointer-coarse:-my-2.5 pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center"
                          >
                            {name(employee)}
                          </Link>
                        ) : (
                          name(employee)
                        )}
                      </h3>
                      <p className="text-small leading-snug text-haze">
                        {employee.title} · {employee.department}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Num value={member.fit.total} suffix="%" className="text-title leading-none text-sky" />
                      <p className="mt-1 ml-auto max-w-24 text-micro leading-snug text-haze">{t('term.teamFit')}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-body">
                    <NumericText>{renderMsg(member.reason)}</NumericText>
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {member.fit.brings.map((s) => (
                      <Badge key={s.skillId} tone="sky">
                        {s.skillName} <span className="num">{s.current.toFixed(1)}</span>
                      </Badge>
                    ))}
                    <Badge tone="muted">
                      {member.talent.qualified ? t(`talent.type.${member.talent.type}`) : t('team.unclassified')}
                    </Badge>
                    {personal ? (
                      <Badge tone={isOverloaded(employee) ? 'warn' : 'muted'}>
                        {t('tracking.col.workload')} <span className="num">{employee.workload}%</span>
                      </Badge>
                    ) : null}
                  </div>

                  {member.workloadRisk && personal ? (
                    <div className="mt-4 flex items-start gap-2 text-small text-warn">
                      <AlertTriangle size={18} aria-hidden className="mt-1 shrink-0" />
                      <div>
                        <p>
                          <NumericText>
                            {t('team.workloadRisk', { name: name(employee), workload: employee.workload }) +
                              backupNote(member)}
                          </NumericText>
                        </p>
                        {employee.activeWork ? (
                          <ul className="mt-1 text-haze">
                            {employee.activeWork.map((item) => (
                              <li key={item.project}>
                                <NumericText>{`${item.project} ${item.loadPct}%`}</NumericText>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-auto pt-4">
                    {/* The breakdown carries performance and workload. */}
                    {personal ? (
                      <Button variant="ghost" className="-ml-5" onClick={() => setExplaining(member)}>
                        {t('team.why')}
                      </Button>
                    ) : (
                      <p className="text-small text-haze">{t('team.private')}</p>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>

        <details className="mt-6">
          <summary className="flex min-h-11 w-fit items-center rounded-lg text-small font-semibold text-sky hover:underline">
            {t('team.steps')}
          </summary>
          <ol className="mt-2 max-w-3xl list-decimal space-y-2 pl-6 text-small text-haze">
            {team.steps.map((step, i) => (
              <li key={i}>
                <NumericText>{renderMsg(step)}</NumericText>
              </li>
            ))}
          </ol>
        </details>
      </section>

      <SlidePanel
        open={explaining !== null}
        onClose={() => setExplaining(null)}
        title={t('team.why')}
        subtitle={explaining ? `${name(explaining.employee)} → ${project.name}` : undefined}
      >
        {explaining ? (
          <>
            <ScoreBreakdown components={explaining.fit.components} total={explaining.fit.total} totalLabel={t('term.teamFit')} />
            <div className="mt-5 rounded-field bg-panel-raised p-5">
              <p className="text-small font-semibold">{t('team.panel.order')}</p>
              <p className="mt-1 text-small leading-relaxed">
                <NumericText>{renderMsg(explaining.reason)}</NumericText>
              </p>
            </div>
            <div className="mt-4 rounded-field bg-panel-raised p-5">
              <p className="text-small font-semibold">{t('team.panel.talent')}</p>
              <p className="mt-1 text-small leading-relaxed">
                <NumericText>{renderMsg(explaining.talent.reason)}</NumericText>
              </p>
            </div>
            <p className="mt-5 text-small text-haze">{t('team.panel.caveat')}</p>
          </>
        ) : null}
      </SlidePanel>
    </div>
  )
}

function SizeButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full transition-[background-color,scale] duration-150 enabled:hover:bg-dot enabled:active:scale-90 disabled:opacity-40"
    >
      {children}
    </button>
  )
}
