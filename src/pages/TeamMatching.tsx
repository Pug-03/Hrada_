import { PageHeader } from '@/components/PageHeader'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Minus, Plus, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { AnalysisLoader } from '@/components/ui/AnalysisLoader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ScoreBreakdown } from '@/components/ui/Explain'
import { NumericText } from '@/components/ui/NumericText'
import { Num } from '@/components/ui/Num'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { EMPLOYEES } from '@/data/employees'
import { getProject, PROJECTS } from '@/data/projects'
import { skillName } from '@/data/skills'
import { useAnalysis } from '@/hooks/useAnalysis'
import { useI18n, useMessage, useName, useNameResolver, useText } from '@/lib/i18n'
import { canViewEmployee, canOpenPath, canViewPerformance, type Session } from '@/lib/permissions'
import { requirementCovered, selectTeam, type TeamMember } from '@/lib/scoring'
import { motion as motionTokens, talentColor } from '@/lib/theme'
import { useSession } from '@/store/session'

/**
 * §11 Screen 5. The team is assembled by greedy coverage (§10.4), not by
 * taking the highest scores, and the screen says so: each card states which
 * open requirement that person was picked to close.
 *
 * Proposals draw on the whole company — finding someone in another department
 * is the point of the product — while a Manager can still only open the full
 * profile of their own team (§8).
 */
export default function TeamMatching() {
  const session = useSession() as unknown as Session
  const reduced = useReducedMotion()
  const { t } = useI18n()
  const name = useName()
  const text = useText()
  const nameOf = useNameResolver()
  const renderMsg = useMessage()
  const [projectId, setProjectId] = useState(PROJECTS[0].id)
  const project = getProject(projectId)
  const [teamSize, setTeamSize] = useState(project.teamSize)
  const [explaining, setExplaining] = useState<TeamMember | null>(null)
  const { running, run } = useAnalysis(880)

  const team = useMemo(
    () => selectTeam(project, EMPLOYEES, teamSize),
    [project, teamSize],
  )

  useEffect(() => {
    setTeamSize(getProject(projectId).teamSize)
    run()
    // Keyed on the project alone, for the same reason as Recruit: `run` is a
    // fresh closure each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  return (
    <div className="space-y-5">
      <div>
        <PageHeader
          title={t('nav.teamMatching')}
          feature="AI Team Matching"
          summary={t('team.hint')}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {PROJECTS.map((option) => (
          <button
            key={option.id}
            onClick={() => setProjectId(option.id)}
            className={`pointer-coarse:min-h-11 rounded-lg border px-3.5 py-2 text-left text-small transition-[background-color,transform] duration-150 hover:-translate-y-0.5 ${
              option.id === projectId
                ? 'border-signal/60 bg-signal/15'
                : 'border-line bg-panel hover:bg-panel-raised'
            }`}
          >
            <span className="block">{option.name}</span>
            <span className="block text-micro text-haze">
              <NumericText>
                {t('team.projectMeta', { size: option.teamSize, months: option.durationMonths })}
              </NumericText>
            </span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card tone="flat" className="lg:col-span-2">
          <CardHeader title={project.name} hint={text(project.description)} />
          <div className="px-5 pb-4">
            <p className="text-micro text-haze">{t('team.requiredSkills')}</p>
            <ul className="mt-1.5 space-y-1 text-small">
              {project.requiredSkills.map((req) => {
                const covered = requirementCovered(team.members, req.skillId, req.level)
                return (
                  <li key={req.skillId} className="flex items-center justify-between gap-3">
                    <span>{skillName(req.skillId)}</span>
                    <span className="flex items-center gap-2">
                      <span className="num text-haze">{req.level.toFixed(1)}</span>
                      <Badge tone={covered ? 'sky' : 'warn'}>
                        {covered ? t('team.covered') : t('team.notCovered')}
                      </Badge>
                    </span>
                  </li>
                )
              })}
            </ul>

            <div className="mt-5 border-t border-line/70 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-small">{t('team.size')}</span>
                <span className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    aria-label={t('team.sizeDown')}
                    onClick={() => setTeamSize((n) => Math.max(2, n - 1))}
                    disabled={teamSize <= 2}
                    className="min-h-11 min-w-11 px-2"
                  >
                    <Minus size={13} />
                  </Button>
                  <Num value={teamSize} className="w-6 text-center text-section text-sky" />
                  <Button
                    variant="secondary"
                    aria-label={t('team.sizeUp')}
                    onClick={() => setTeamSize((n) => Math.min(6, n + 1))}
                    disabled={teamSize >= 6}
                    className="min-h-11 min-w-11 px-2"
                  >
                    <Plus size={13} />
                  </Button>
                </span>
              </div>
              <p className="mt-2 text-micro leading-relaxed text-haze">
                <NumericText>{t('team.sizeNote')}</NumericText>
              </p>
            </div>

            <div className="mt-5 border-t border-line/70 pt-4">
              <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-small text-sky">
                {t('team.steps')}
              </summary>
              <ol className="mt-1.5 space-y-1.5 text-micro leading-relaxed text-haze">
                {team.steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="num shrink-0 text-sky">{i + 1}</span>
                    <span>
                      <NumericText>{renderMsg(step)}</NumericText>
                    </span>
                  </li>
                ))}
              </ol>
              </details>
            </div>
          </div>
        </Card>

        <div className="space-y-3 lg:col-span-3">
          {running ? (
            <AnalysisLoader
              message={t('team.analysing', {
                count: EMPLOYEES.length,
                skills: project.requiredSkills.length,
              })}
              rows={teamSize}
            />
          ) : (
            <>
              {team.developingTalentSwap ? (
                <Card tone="quiet" className="border-sky/30 px-4 py-3">
                  <p className="text-micro leading-relaxed text-sky">
                    <NumericText>{renderMsg(team.developingTalentSwap.reason)}</NumericText>
                  </p>
                </Card>
              ) : null}

              <ul data-guide="4" className="scroll-mt-20 space-y-3">
                <AnimatePresence initial={false} mode="popLayout">
                  {team.members.map((member) => (
                    <motion.li
                      key={member.employee.id}
                      layout={!reduced}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                      transition={reduced ? { duration: 0.12 } : motionTokens.reorder}
                    >
                      <Card tone="flat" className="p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-body font-semibold">
                              {canViewEmployee(session, member.employee.id) ? (
                                <Link to={`/employees/${member.employee.id}`} className="hover:text-sky">
                                  {name(member.employee)}
                                </Link>
                              ) : (
                                name(member.employee)
                              )}
                            </p>
                            <p className="mt-0.5 text-micro text-haze">
                              {member.employee.title} · {member.employee.department}
                            </p>
                          </div>
                          <div className="flex items-start gap-3">
                            <Badge
                              tone="muted"
                              className="mt-1"
                              // Talent type is the one place a non-palette hue appears,
                              // and it is meaning, not decoration.
                            >
                              <span style={{ color: member.talent.qualified ? talentColor[member.talent.type] : undefined }}>
                                {member.talent.qualified ? t(`talent.type.${member.talent.type}`) : t('team.unclassified')}
                              </span>
                            </Badge>
                            <div className="text-right">
                              <p className="text-micro text-haze">{t('term.teamFit')}</p>
                              <Num value={member.fit.total} decimals={1} suffix="%" className="text-section text-sky" />
                            </div>
                          </div>
                        </div>

                        <p className="mt-3 text-micro leading-relaxed text-haze">
                          <NumericText>{renderMsg(member.reason)}</NumericText>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {member.fit.brings.map((s) => (
                            <Badge key={s.skillId} tone="sky">
                              {s.skillName} <span className="num">{s.current.toFixed(1)}</span>
                            </Badge>
                          ))}
                          {canViewPerformance(session, member.employee.id) ? (
                            <Badge tone={member.employee.workload > 85 ? 'warn' : 'muted'}>
                              {t('tracking.col.workload')} <span className="num">{member.employee.workload}%</span>
                            </Badge>
                          ) : null}
                        </div>

                        {member.workloadRisk && canViewPerformance(session, member.employee.id) ? (
                          <div className="mt-3 flex items-start gap-2 rounded-lg border border-warn/40 bg-warn/10 px-3 py-2">
                            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warn" />
                            <div className="text-micro leading-relaxed text-warn">
                              <p>
                                <NumericText>
                                  {t('team.workloadRisk', {
                                    name: name(member.employee),
                                    workload: member.employee.workload,
                                  })}
                                </NumericText>
                                {member.backupId ? (
                                  <NumericText>
                                    {t('team.workloadBackup', { name: nameOf(member.backupId) })}
                                  </NumericText>
                                ) : null}
                              </p>
                              {/* What the % is made of — same data the Profile's
                                  WorkloadBreakdown draws from, condensed to fit
                                  this warning box rather than a stacked bar. */}
                              {member.employee.activeWork ? (
                                <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-warn/80">
                                  {member.employee.activeWork.map((item) => (
                                    <li key={item.project}>
                                      <NumericText>{item.project}</NumericText>{' '}
                                      <span className="num">{item.loadPct}%</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : null}
                            </div>
                          </div>
                        ) : null}

                        <div className="mt-3">
                          {/* §8 — the breakdown carries performance and workload. */}
                          {canViewPerformance(session, member.employee.id) ? (
                            <Button variant="ghost" onClick={() => setExplaining(member)}>
                              {t('team.why')}
                            </Button>
                          ) : (
                            <p className="text-micro text-haze">{t('team.private')}</p>
                          )}
                        </div>
                      </Card>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>

              {team.teamGaps.length > 0 ? (
                <Card tone="flat" className="border-warn/40 p-4">
                  <div className="flex items-start gap-2">
                    <Users size={15} className="mt-0.5 shrink-0 text-warn" />
                    <div>
                      <p className="text-small text-warn">{t('team.gapsTitle')}</p>
                      <ul className="mt-1.5 space-y-1 text-micro text-haze">
                        {team.teamGaps.map((gap) => (
                          <li key={gap.skillId}>
                            <NumericText>
                              {t('team.gapItem', {
                                skill: gap.skillName,
                                current: gap.current.toFixed(1),
                                required: gap.required.toFixed(1),
                              })}
                            </NumericText>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-micro leading-relaxed text-haze">
                        {t(canOpenPath(session, '/recruit') ? 'team.gapsChoice' : 'team.gapsHandOff')}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {canOpenPath(session, '/recruit') ? (
                          <Link to="/recruit">
                            <Button variant="primary">{t('team.openRole')}</Button>
                          </Link>
                        ) : null}
                        {canOpenPath(session, '/learning') ? (
                          <Link to="/learning">
                            <Button variant="secondary">{t('team.viewLearning')}</Button>
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </Card>
              ) : (
                <Card tone="quiet" className="px-4 py-3">
                  <p className="text-micro text-sky">{t('team.complete')}</p>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      <SlidePanel
        open={explaining !== null}
        onClose={() => setExplaining(null)}
        title={t('team.why')}
        subtitle={explaining ? `${name(explaining.employee)} → ${project.name}` : undefined}
      >
        {explaining ? (
          <>
            <ScoreBreakdown components={explaining.fit.components} total={explaining.fit.total} totalLabel={t('term.teamFit')} />
            <div className="mt-5 rounded-lg border border-line bg-panel-raised/60 p-3.5">
              <p className="text-micro text-haze">{t('team.panel.order')}</p>
              <p className="mt-1 text-small leading-relaxed">
                <NumericText>{renderMsg(explaining.reason)}</NumericText>
              </p>
            </div>
            <div className="mt-4 rounded-lg border border-line bg-panel-raised/60 p-3.5">
              <p className="text-micro text-haze">{t('team.panel.talent')}</p>
              <p className="mt-1 text-small leading-relaxed">
                <NumericText>{renderMsg(explaining.talent.reason)}</NumericText>
              </p>
            </div>
            <p className="mt-5 text-micro leading-relaxed text-haze">{t('team.panel.caveat')}</p>
          </>
        ) : null}
      </SlidePanel>
    </div>
  )
}
