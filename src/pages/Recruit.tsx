import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/PageHeader'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CalendarCheck, ThumbsDown, ThumbsUp, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { ResumeDropZone } from '@/components/ResumeDropZone'
import { AnalysisLoader } from '@/components/ui/AnalysisLoader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ScoreBreakdown } from '@/components/ui/Explain'
import { NumericText } from '@/components/ui/NumericText'
import { Num } from '@/components/ui/Num'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { CANDIDATES } from '@/data/candidates'
import { getJob, JOBS } from '@/data/jobs'
import { skillName } from '@/data/skills'
import type { Candidate } from '@/data/types'
import { useAnalysis } from '@/hooks/useAnalysis'
import { useI18n, useName, useText, type TranslationKey } from '@/lib/i18n'
import { canViewSalary, type Session } from '@/lib/permissions'
import { rankCandidates, type CandidateMatchResult } from '@/lib/scoring'
import { motion as motionTokens } from '@/lib/theme'
import { useResumes } from '@/store/resumes'
import { useDecisions, type CandidateDecision } from '@/store/decisions'
import { useSession } from '@/store/session'
import { useToast } from '@/store/toast'

/**
 * §11 Screen 4. Two rules shape this screen:
 *   — the critical-gap warning is shown separately from the score, because the
 *     top scorer here is exactly the person carrying one (§9.6a);
 *   — no button rejects anybody automatically (§12). Pass / Reject / Schedule
 *     Interview are all recorded as a human's decision, and all reversible.
 */
const DECISION_LABEL: Record<CandidateDecision, TranslationKey> = {
  interview: 'recruit.decision.interview',
  pass: 'recruit.decision.pass',
  reject: 'recruit.decision.reject',
}
const DECISION_DONE: Record<CandidateDecision, TranslationKey> = {
  interview: 'recruit.decision.interview.done',
  pass: 'recruit.decision.pass.done',
  reject: 'recruit.decision.reject.done',
}

export default function Recruit() {
  const session = useSession() as unknown as Session
  const reduced = useReducedMotion()
  const { t } = useI18n()
  const name = useName()
  const text = useText()
  const [params] = useSearchParams()
  const [jobId, setJobId] = useState(
    () => JOBS.find((j) => j.id === params.get('job'))?.id ?? JOBS[0].id,
  )
  const [explaining, setExplaining] = useState<{ candidate: Candidate; match: CandidateMatchResult } | null>(null)
  const { running, run } = useAnalysis(820)
  const decisions = useDecisions((s) => s.decisions)
  const decide = useDecisions((s) => s.decide)
  const undo = useDecisions((s) => s.undo)
  const pushToast = useToast((s) => s.push)

  const job = getJob(jobId)

  const addedCandidates = useResumes((s) => s.candidates)
  const addCandidate = useResumes((s) => s.add)
  const [resumeDraw, setResumeDraw] = useState(0)
  const onResumeResult = (candidate: Candidate) => {
    addCandidate(candidate)
    setResumeDraw((d) => d + 1)
    pushToast(t('recruit.dropzone.added', { name: name(candidate), job: job.title }))
  }

  const ranked = useMemo(
    () => rankCandidates(job, [...CANDIDATES, ...addedCandidates]),
    [job, addedCandidates],
  )

  // Re-run the analysis state whenever the job changes, so the screen shows
  // the work being done rather than swapping lists instantly.
  useEffect(() => {
    run()
    // Intentionally keyed on the job alone: `run` is recreated every render,
    // so listing it here would restart the analysis in a loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId])

  const onDecide = (candidate: Candidate, decision: CandidateDecision) => {
    decide(candidate.id, decision)
    pushToast(`${t(DECISION_DONE[decision])} — ${name(candidate)}`)
  }

  return (
    <div className="space-y-5">
      <div>
        <PageHeader
          title={t('nav.recruit')}
          feature="AI Recruit"
          summary={t('recruit.hint')}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {JOBS.map((option) => (
          <button
            key={option.id}
            onClick={() => setJobId(option.id)}
            className={`pointer-coarse:min-h-11 rounded-2xl px-4 py-2.5 text-left text-small transition-[background-color,transform] duration-150 hover:-translate-y-0.5 ${
              option.id === jobId
                ? 'bg-brand text-on-brand [&_span]:text-on-brand'
                : 'bg-panel hover:bg-panel-raised'
            }`}
          >
            <span className="block">{option.title}</span>
            <span className="block text-micro text-haze">{option.department}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card tone="flat" className="lg:col-span-2">
          <CardHeader title={job.title} hint={text(job.description)} />
          <div className="space-y-3 px-5 pb-4 text-small">
            <Requirement label={t('recruit.required')} items={job.requiredSkills} />
            <Requirement label={t('recruit.preferred')} items={job.preferredSkills} />
            <div className="flex justify-between border-t border-line/70 pt-3 text-haze">
              <span>{t('recruit.minExperience')}</span>
              <span className="num text-text">{t('common.years', { count: job.minExperience })}</span>
            </div>
            <div className="flex justify-between text-haze">
              <span>{t('recruit.employment')}</span>
              <span className="text-text">
                {job.employmentType} · <NumericText>{text(job.location)}</NumericText>
              </span>
            </div>
            {canViewSalary(session) ? (
              <div className="flex justify-between text-haze">
                <span>{t('recruit.salary')}</span>
                <span className="num text-text">
                  {job.salaryRange.min.toLocaleString()}–{job.salaryRange.max.toLocaleString()} {job.salaryRange.currency}
                </span>
              </div>
            ) : null}
            <div className="border-t border-line/70 pt-3">
              <p className="text-micro text-haze">{t('recruit.responsibilities')}</p>
              <ul className="mt-1.5 space-y-1 text-haze">
                {job.responsibilities.map((item) => (
                  <li key={text(item)}>· {text(item)}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-line/70 pt-3">
              <p className="text-micro text-haze">{t('recruit.dropzone.title')}</p>
              <div className="mt-1.5">
                <ResumeDropZone jobId={job.id} draw={resumeDraw} onResult={onResumeResult} />
              </div>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-3">
          {running ? (
            <AnalysisLoader
              message={t('recruit.analysing', {
                candidates: ranked.length,
                skills: job.requiredSkills.length,
                job: job.title,
              })}
              rows={ranked.length}
            />
          ) : (
            <ul data-guide="3" className="scroll-mt-20 space-y-3">
              <AnimatePresence initial={false}>
                {ranked.map(({ candidate, match }, index) => {
                  const decision = decisions[candidate.id]
                  return (
                    <motion.li
                      key={candidate.id}
                      layout={!reduced}
                      transition={reduced ? { duration: 0.12 } : motionTokens.reorder}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                    >
                      <Card tone="flat" className="p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-body font-semibold">
                              <span className="num mr-2 text-haze">#{index + 1}</span>
                              {name(candidate)}
                              {candidate.id.startsWith('cand-resume-') ? (
                                <Badge tone="warn" className="ml-2">
                                  {t('recruit.simulatedBadge')}
                                </Badge>
                              ) : null}
                            </p>
                            <p className="mt-0.5 text-micro text-haze">
                              <NumericText>
                                {t('recruit.candidateMeta', {
                                  education: text(candidate.education),
                                  years: candidate.yearsExperience,
                                  score: candidate.assessmentScore,
                                })}
                              </NumericText>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-baseline gap-2 sm:block sm:text-right">
                            <p className="text-micro text-haze">{t('term.matchScore')}</p>
                            <Num
                              value={match.total}
                              decimals={1}
                              className={`text-title leading-none ${match.total < 60 ? 'text-haze' : 'text-sky'}`}
                            />
                          </div>
                        </div>

                        {match.hasCriticalGap ? (
                          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-critical/10 px-3 py-2">
                            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-critical" />
                            <p className="text-micro leading-relaxed text-critical">
                              <NumericText>
                                {t('recruit.criticalWarning', {
                                  threshold: '1.0',
                                  gaps: match.criticalGaps
                                    .map((g) =>
                                      t('recruit.criticalGapItem', {
                                        skill: g.skillName,
                                        current: g.current.toFixed(1),
                                        required: g.required.toFixed(1),
                                      }),
                                    )
                                    .join(' · '),
                                })}
                              </NumericText>
                            </p>
                          </div>
                        ) : null}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {match.strengths.slice(0, 3).map((s) => (
                            <Badge key={s.skillId} tone="sky">
                              {s.skillName} <span className="num">{s.current.toFixed(1)}</span>
                            </Badge>
                          ))}
                          {match.requiredGaps.map((s) => (
                            <Badge key={s.skillId} tone="warn">
                              <NumericText>
                                {t('recruit.gapBadge', { skill: s.skillName, gap: s.gap.toFixed(1) })}
                              </NumericText>
                            </Badge>
                          ))}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <Button variant="ghost" onClick={() => setExplaining({ candidate, match })}>
                            {t('recruit.why')}
                          </Button>
                          <div className="ml-auto flex flex-wrap gap-2">
                            {decision ? (
                              <>
                                <Badge tone={decision === 'reject' ? 'critical' : 'sky'}>
                                  {t(DECISION_DONE[decision])}
                                </Badge>
                                <Button variant="ghost" icon={<Undo2 size={14} />} onClick={() => undo(candidate.id)}>
                                  {t('recruit.undo')}
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="primary"
                                  icon={<CalendarCheck size={14} />}
                                  onClick={() => onDecide(candidate, 'interview')}
                                >
                                  {t(DECISION_LABEL.interview)}
                                </Button>
                                <Button icon={<ThumbsUp size={14} />} onClick={() => onDecide(candidate, 'pass')}>
                                  {t(DECISION_LABEL.pass)}
                                </Button>
                                <Button
                                  variant="danger"
                                  icon={<ThumbsDown size={14} />}
                                  onClick={() => onDecide(candidate, 'reject')}
                                >
                                  {t(DECISION_LABEL.reject)}
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </Card>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
          <p className="mt-3 text-micro leading-relaxed text-haze">{t('recruit.noAutoReject')}</p>
        </div>
      </div>

      <SlidePanel
        open={explaining !== null}
        onClose={() => setExplaining(null)}
        title={t('recruit.why')}
        subtitle={explaining ? `${name(explaining.candidate)} → ${job.title}` : undefined}
      >
        {explaining ? (
          <>
            <ScoreBreakdown
              components={explaining.match.components}
              total={explaining.match.total}
              totalLabel={t('term.matchScore')}
            />

            {explaining.match.hasCriticalGap ? (
              <div className="mt-5 rounded-2xl bg-critical/10 p-3.5">
                <p className="text-small text-critical">{t('recruit.panel.criticalGap')}</p>
                <ul className="mt-2 space-y-1 text-micro text-critical/90">
                  {explaining.match.criticalGaps.map((g) => (
                    <li key={g.skillId}>
                      <NumericText>
                        {t('recruit.panel.criticalDetail', {
                          skill: g.skillName,
                          current: g.current.toFixed(1),
                          required: g.required.toFixed(1),
                          gap: g.gap.toFixed(1),
                        })}
                      </NumericText>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {explaining.candidate.skills.some((s) => s.extractedFrom) ? (
              <div className="mt-5">
                <p className="text-small font-semibold text-warn">{t('recruit.panel.simulated')}</p>
                <p className="text-micro text-haze">{t('recruit.panel.extractedFrom')}</p>
                <ul className="mt-1.5 space-y-2">
                  {explaining.candidate.skills
                    .filter((s) => s.extractedFrom)
                    .map((s) => (
                      <li key={s.skillId} className="rounded-2xl bg-panel-raised p-2.5">
                        <div className="flex items-baseline justify-between gap-3 text-small">
                          <span>{skillName(s.skillId)}</span>
                          <span className="num text-sky">{s.level.toFixed(1)}</span>
                        </div>
                        <p className="mt-1 text-micro leading-relaxed text-haze">
                          “<NumericText>{text(s.extractedFrom!)}</NumericText>”
                        </p>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-5">
              <p className="text-micro text-haze">{t('recruit.panel.strengths')}</p>
              <ul className="mt-1.5 space-y-1 text-small">
                {explaining.match.strengths.length === 0 ? (
                  <li className="text-haze">{t('recruit.panel.noStrengths')}</li>
                ) : (
                  explaining.match.strengths.map((s) => (
                    <li key={s.skillId} className="flex justify-between gap-3">
                      <span>{s.skillName}</span>
                      <span className="num text-sky">{s.current.toFixed(1)}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="mt-5">
              <p className="text-micro text-haze">{t('recruit.panel.gaps')}</p>
              <ul className="mt-1.5 space-y-1 text-small">
                {explaining.match.requiredGaps.length === 0 ? (
                  <li className="text-haze">{t('recruit.panel.noGaps')}</li>
                ) : (
                  explaining.match.requiredGaps.map((s) => (
                    <li key={s.skillId} className="flex justify-between gap-3">
                      <span>{s.skillName}</span>
                      <span className="num text-warn">
                        {s.current.toFixed(1)} / {s.required.toFixed(1)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="mt-5">
              <p className="text-micro text-haze">{t('recruit.panel.background')}</p>
              <ul className="mt-1.5 space-y-1 text-small text-haze">
                <li>Certifications: {explaining.candidate.certifications.join(', ') || t('common.none')}</li>
                <li>
                  {t('recruit.panel.projects')}: {explaining.candidate.projects.map((p) => p.name).join(', ')}
                </li>
                {explaining.candidate.portfolio ? <li>Portfolio: {explaining.candidate.portfolio}</li> : null}
              </ul>
            </div>

            <p className="mt-5 text-micro leading-relaxed text-haze">{t('recruit.panel.caveat')}</p>
          </>
        ) : null}
      </SlidePanel>
    </div>
  )
}

function Requirement({
  label,
  items,
}: {
  label: string
  items: { skillId: import('@/data/types').SkillId; level: number }[]
}) {
  if (items.length === 0) return null
  return (
    <div>
      <p className="text-micro text-haze">{label}</p>
      <ul className="mt-1.5 space-y-1">
        {items.map((item) => (
          <li key={item.skillId} className="flex justify-between gap-3">
            <span>{skillName(item.skillId)}</span>
            <span className="num text-haze">{item.level.toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
