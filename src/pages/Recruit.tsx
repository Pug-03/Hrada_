import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Check, Undo2, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'

import { PageHeader } from '@/components/PageHeader'
import { ResumeDropZone } from '@/components/ResumeDropZone'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Choice, Choices } from '@/components/ui/Choice'
import { ScoreBreakdown } from '@/components/ui/Explain'
import { Num } from '@/components/ui/Num'
import { NumericText } from '@/components/ui/NumericText'
import { SlidePanel } from '@/components/ui/SlidePanel'
import { CANDIDATES } from '@/data/candidates'
import { JOBS } from '@/data/jobs'
import { skillName } from '@/data/skills'
import type { Candidate, SkillId } from '@/data/types'
import { cn } from '@/lib/cn'
import { useI18n, useName, useText, type TranslationKey } from '@/lib/i18n'
import { canViewSalary, type Session } from '@/lib/permissions'
import { rankCandidates, type CandidateMatchResult } from '@/lib/scoring'
import { motion as motionTokens } from '@/lib/theme'
import { useDecisions, type CandidateDecision } from '@/store/decisions'
import { useResumes } from '@/store/resumes'
import { useSession } from '@/store/session'
import { useToast } from '@/store/toast'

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

/** Deciding swaps the buttons, so a keyboard user is put on the ones that replaced them. */
const focusActions = (candidateId: string) =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`#decide-${candidateId} button`)?.focus({ preventScroll: true }),
  )

/**
 * Who fits a job. The warning about a missing must-have skill stands apart from
 * the score, because the top scorer can be the one carrying it. Nobody is
 * rejected automatically: every decision is a person's, and can be undone.
 */
export default function Recruit() {
  const session = useSession() as unknown as Session
  const reduced = useReducedMotion()
  const { t } = useI18n()
  const name = useName()
  const text = useText()
  const [params, setParams] = useSearchParams()
  const [explaining, setExplaining] = useState<{ candidate: Candidate; match: CandidateMatchResult } | null>(null)
  const decisions = useDecisions((s) => s.decisions)
  const decide = useDecisions((s) => s.decide)
  const undo = useDecisions((s) => s.undo)
  const pushToast = useToast((s) => s.push)
  // The candidate just decided or undone: only their row animates, not every row on load.
  const [touched, setTouched] = useState<string | null>(null)

  const job = JOBS.find((j) => j.id === params.get('job')) ?? JOBS[0]

  const addedCandidates = useResumes((s) => s.candidates)
  const addCandidate = useResumes((s) => s.add)
  // Counted from what was added, so the next résumé differs even after a reload.
  const resumeDraw = addedCandidates.filter((c) => c.appliedJobId === job.id).length
  const onResumeResult = (candidate: Candidate) => {
    addCandidate(candidate)
    pushToast(t('recruit.dropzone.added', { name: name(candidate), job: job.title }))
  }

  const ranked = useMemo(() => rankCandidates(job, [...CANDIDATES, ...addedCandidates]), [job, addedCandidates])
  const top = ranked[0]
  // When the highest score hides a missing must-have, say who has them all.
  const complete = top?.match.hasCriticalGap ? ranked.find((r) => r.match.requiredGaps.length === 0) : undefined

  const onDecide = (candidate: Candidate, decision: CandidateDecision) => {
    decide(candidate.id, decision)
    setTouched(candidate.id)
    focusActions(candidate.id)
    pushToast(`${name(candidate)}: ${t(DECISION_DONE[decision])}`)
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t('nav.recruit')} summary={t('recruit.hint')} />

      <Choices label={t('recruit.pickJob')}>
        {JOBS.map((option) => (
          <Choice
            key={option.id}
            selected={option.id === job.id}
            onSelect={() => setParams({ job: option.id }, { replace: true })}
            title={option.title}
            note={option.department}
          />
        ))}
      </Choices>

      <div aria-live="polite" className="max-w-4xl">
      <p className="text-title leading-snug font-semibold tracking-[-0.01em]">
        <NumericText>
          {top
            ? t(top.match.hasCriticalGap ? 'ask.hire.gap' : 'ask.hire', {
                job: job.title,
                name: name(top.candidate),
                score: top.match.total.toFixed(1),
                gaps: top.match.criticalGaps.map((g) => g.skillName).join(', '),
              })
            : t('ask.hire.none', { job: job.title })}
        </NumericText>
      </p>
      {complete ? (
        <p className="mt-2 text-section leading-snug text-haze">
          <NumericText>
            {t('recruit.complete', { name: name(complete.candidate), score: complete.match.total.toFixed(1) })}
          </NumericText>
        </p>
      ) : null}
      </div>

      <div className="ruled grid grid-cols-1 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <ul className="divide-y divide-line border-t border-line-strong">
            <AnimatePresence initial={false}>
              {ranked.map(({ candidate, match }, index) => {
                const decision = decisions[candidate.id]
                return (
                  <motion.li
                    key={candidate.id}
                    data-guide={index === 0 ? 4 : undefined}
                    layout={reduced ? false : 'position'}
                    transition={reduced ? { duration: 0.12 } : motionTokens.reorder}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-6 @2xl:py-7"
                  >
                    <div className="flex items-start justify-between gap-5">
                      <div className="min-w-0 pt-1">
                        <h2 className="text-section leading-snug font-semibold">
                          <span className="num font-normal text-haze">{index + 1}</span>
                          <span aria-hidden className="mx-3 inline-block h-[0.9em] w-px bg-line-strong align-[-0.1em]" />
                          {name(candidate)}
                          {candidate.id.startsWith('cand-resume-') ? (
                            <Badge tone="warn" className="ml-2 align-middle">
                              {t('recruit.simulatedBadge')}
                            </Badge>
                          ) : null}
                        </h2>
                      </div>
                      <div className="shrink-0 text-right">
                        <Num
                          value={match.total}
                          decimals={1}
                          className={cn(
                            'text-display leading-none tracking-[-0.03em]',
                            match.total < 60 ? 'text-haze' : 'text-sky',
                          )}
                        />
                        <p className="mt-1 ml-auto max-w-36 text-micro leading-snug text-haze">
                          <NumericText>{t('term.matchScore')}</NumericText>
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-small text-haze">
                      <NumericText>
                        {t('recruit.candidateMeta', {
                          education: text(candidate.education),
                          years: candidate.yearsExperience,
                          score: candidate.assessmentScore,
                        })}
                      </NumericText>
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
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

                    <button
                      onClick={() => setExplaining({ candidate, match })}
                      className="mt-2 min-h-11 rounded-lg text-small font-semibold text-sky hover:underline"
                    >
                      {t('recruit.why')}
                    </button>

                    {match.hasCriticalGap ? (
                      <p className="mt-2 flex items-start gap-2 text-small text-critical">
                        <AlertTriangle size={18} aria-hidden className="mt-1 shrink-0" />
                        <span>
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
                                .join(', '),
                            })}
                          </NumericText>
                        </span>
                      </p>
                    ) : null}

                    <div
                      id={`decide-${candidate.id}`}
                      className={cn('mt-4 flex flex-wrap items-center gap-2', touched === candidate.id && 'decide-in')}
                    >
                      {decision ? (
                        <>
                          <Badge tone={decision === 'reject' ? 'critical' : 'sky'} className="decide-badge">
                            {decision === 'reject' ? (
                              <X size={14} strokeWidth={3} aria-hidden className="decide-tick" />
                            ) : (
                              <Check size={14} strokeWidth={3} aria-hidden className="decide-tick" />
                            )}
                            {t(DECISION_DONE[decision])}
                          </Badge>
                          <Button variant="ghost" icon={<Undo2 size={18} aria-hidden />} onClick={() => {
                              undo(candidate.id)
                              setTouched(candidate.id)
                              focusActions(candidate.id)
                            }}>
                            {t('recruit.undo')}
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant={index === 0 ? 'primary' : 'secondary'}
                            onClick={() => onDecide(candidate, 'interview')}
                          >
                            {t(DECISION_LABEL.interview)}
                          </Button>
                          <Button onClick={() => onDecide(candidate, 'pass')}>{t(DECISION_LABEL.pass)}</Button>
                          <Button variant="danger" onClick={() => onDecide(candidate, 'reject')}>
                            {t(DECISION_LABEL.reject)}
                          </Button>
                        </>
                      )}
                    </div>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
          <p className="mt-5 text-small text-haze">{t('recruit.noAutoReject')}</p>
        </div>

        <div className="space-y-10">
          <Card className="pt-5 pb-2">
            <h2 className="text-body font-semibold">{t('recruit.dropzone.title')}</h2>
            <div className="mt-3">
              <ResumeDropZone jobId={job.id} draw={resumeDraw} onResult={onResumeResult} />
            </div>
          </Card>

          <Card className="pt-5 pb-2">
            <h2 className="text-body font-semibold">{t('recruit.jobDetails')}</h2>
            <p className="mt-1 text-small text-haze">{text(job.description)}</p>
            <div className="mt-5 space-y-5 text-small">
              <Requirement label={t('recruit.required')} items={job.requiredSkills} />
              <Requirement label={t('recruit.preferred')} items={job.preferredSkills} />
              <dl className="space-y-3">
                <Detail label={t('recruit.minExperience')}>{t('common.years', { count: job.minExperience })}</Detail>
                <Detail label={t('recruit.employment')}>
                  <NumericText>{`${t(`employment.${job.employmentType}`)} · ${text(job.location)}`}</NumericText>
                </Detail>
                {canViewSalary(session) ? (
                  <Detail label={t('recruit.salary')}>
                    {job.salaryRange.min.toLocaleString()}–{job.salaryRange.max.toLocaleString()}{' '}
                    {job.salaryRange.currency}
                  </Detail>
                ) : null}
              </dl>
              <div>
                <h3 className="font-semibold">{t('recruit.responsibilities')}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-haze marker:text-line-strong">
                  {job.responsibilities.map((item) => (
                    <li key={text(item)}>{text(item)}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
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
              <div className="mt-5 rounded-field bg-critical/10 p-5">
                <p className="text-small text-critical">{t('recruit.panel.criticalGap')}</p>
                <ul className="mt-2 space-y-1 text-small text-critical">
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
              <div className="mt-7">
                <p className="text-small font-semibold text-warn">{t('recruit.panel.simulated')}</p>
                <p className="text-small font-semibold">{t('recruit.panel.extractedFrom')}</p>
                <ul className="mt-1.5 space-y-2">
                  {explaining.candidate.skills
                    .filter((s) => s.extractedFrom)
                    .map((s) => (
                      <li key={s.skillId} className="rounded-field bg-panel-raised p-4">
                        <div className="flex items-baseline justify-between gap-3 text-small">
                          <span>{skillName(s.skillId)}</span>
                          <span className="num text-sky">{s.level.toFixed(1)}</span>
                        </div>
                        <p className="mt-1 text-small text-haze">
                          “<NumericText>{text(s.extractedFrom!)}</NumericText>”
                        </p>
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-7">
              <p className="text-small font-semibold">{t('recruit.panel.strengths')}</p>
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

            <div className="mt-7">
              <p className="text-small font-semibold">{t('recruit.panel.gaps')}</p>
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

            <div className="mt-7">
              <p className="text-small font-semibold">{t('recruit.panel.background')}</p>
              <ul className="mt-1.5 space-y-1 text-small text-haze">
                <li>Certifications: {explaining.candidate.certifications.join(', ') || t('common.none')}</li>
                <li>
                  {t('recruit.panel.projects')}: {explaining.candidate.projects.map((p) => p.name).join(', ')}
                </li>
                {explaining.candidate.portfolio ? <li>Portfolio: {explaining.candidate.portfolio}</li> : null}
              </ul>
            </div>

            <p className="mt-5 text-small text-haze">{t('recruit.panel.caveat')}</p>
          </>
        ) : null}
      </SlidePanel>
    </div>
  )
}

function Requirement({ label, items }: { label: string; items: { skillId: SkillId; level: number }[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="font-semibold">{label}</h3>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item.skillId} className="flex justify-between gap-3 text-haze">
            <span>{skillName(item.skillId)}</span>
            <span className="num text-text">{item.level.toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-semibold">{label}</dt>
      <dd className="num text-haze">{children}</dd>
    </div>
  )
}
