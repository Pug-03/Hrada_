import { PageHeader } from '@/components/PageHeader'
import { useMemo, useState } from 'react'

import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { NumericText } from '@/components/ui/NumericText'
import { keepTogether, useI18n, useName, type TranslationKey } from '@/lib/i18n'
import { renderInsight } from '@/lib/i18n/insights'
import { canOpen, canOpenPath, insightScope, visibleEmployees, type Session } from '@/lib/permissions'
import { generateInsights, OWNERSHIP_BAR, personToGrow, type Insight, type InsightKind } from '@/lib/scoring'
import { useSession } from '@/store/session'

/**
 * §11 Screen 8. Grouped by urgency, every card expands to the numbers it came
 * from and the rule that produced it, and every card ends in a link to the
 * screen where something can actually be done about it.
 *
 * At-Risk can still be the long group on this dataset, so it shows the five
 * thinnest benches first and expands to the rest on request, rather than
 * burying the critical finding under them.
 */
const GROUPS: {
  kind: InsightKind
  titleKey: TranslationKey
  hintKey: TranslationKey
  /** Only At-Risk is capped — it is the long group, and it buries the rest. */
  cap?: number
  capNoteKey?: TranslationKey
  /** Splits At-Risk into what has work waiting on it and what does not. */
  urgent?: boolean
}[] = [
  {
    kind: 'critical-skill-gap',
    titleKey: 'insights.group.critical',
    hintKey: 'insights.group.critical.hint',
  },
  {
    kind: 'at-risk-skill',
    urgent: true,
    titleKey: 'insights.group.atRiskUrgent',
    hintKey: 'insights.group.atRiskUrgent.hint',
    cap: 5,
    capNoteKey: 'insights.group.atRisk.note',
  },
  {
    kind: 'at-risk-skill',
    urgent: false,
    titleKey: 'insights.group.atRisk',
    hintKey: 'insights.group.atRisk.hint',
    cap: 5,
    capNoteKey: 'insights.group.atRisk.note',
  },
  {
    kind: 'workload-risk',
    titleKey: 'insights.group.workload',
    hintKey: 'insights.group.workload.hint',
  },
  {
    kind: 'growth-opportunity',
    titleKey: 'insights.group.opportunity',
    hintKey: 'insights.group.opportunity.hint',
  },
]

export default function Insights() {
  const session = useSession() as unknown as Session
  const { t, locale } = useI18n()
  const name = useName()
  const employees = useMemo(() => visibleEmployees(session), [session])
  const insights = useMemo(() => generateInsights(employees), [employees])
  const scope = insightScope(session)

  // The most urgent finding opens the screen as a sentence, with what to do.
  const lead = insights[0]
  const rendered = lead ? renderInsight(lead, t, locale) : null
  const leadSkill = lead && 'skillId' in lead.payload ? lead.payload.skillId : null
  // Hiring is one answer to a missing skill. Growing whoever is closest is the other.
  const closest =
    leadSkill && lead.kind === 'critical-skill-gap' && canOpen(session, 'learning')
      ? personToGrow(leadSkill, employees)
      : undefined

  return (
    <div className="space-y-14">
      <div>
        <PageHeader
          title={t('nav.insights')}
          summary={`${
            scope === 'team'
              ? t('common.scopeTeam', { department: session.managerDepartment ?? '' })
              : t('common.scopeOrg')
          } · ${t('insights.hint')}`}
        />
      </div>

      {lead && rendered ? (
        <section aria-labelledby="lead" data-guide="2" className="max-w-4xl scroll-mt-20 border-t border-line-strong pt-8">
          <h2 id="lead" className="font-display text-[clamp(1.75rem,1.2rem+2.4vw,2.75rem)] leading-[1.2] font-medium tracking-[-0.01em] text-balance">
            <NumericText>{keepTogether(rendered.title)}</NumericText>
          </h2>
          <p className="mt-4 max-w-2xl text-body text-haze">
            <NumericText>{rendered.computedFrom}</NumericText>
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {closest ? (
              <ButtonLink
                variant="primary"
                to={`/learning?person=${closest.id}&skill=${leadSkill}`}
                className="min-h-12 px-6 text-body"
              >
                {keepTogether(t('ask.link.plan', { name: name(closest) }))}
              </ButtonLink>
            ) : null}
            {canOpenPath(session, lead.to) ? (
              <ButtonLink variant={closest ? undefined : 'primary'} to={lead.to} className="min-h-12 px-6 text-body">
                {rendered.actionLabel}
              </ButtonLink>
            ) : null}
          </div>
        </section>
      ) : null}

      {GROUPS.map((group) => {
        const items = insights.filter(
          (i) =>
            i.kind === group.kind &&
            (i.payload.kind !== 'at-risk-skill' || i.payload.urgent === group.urgent),
        )
        if (items.length === 0) return null
        return <InsightGroup key={group.titleKey} group={group} items={items} bar={OWNERSHIP_BAR} />
      })}
    </div>
  )
}

export function InsightGroup({
  group,
  items,
  bar,
}: {
  group: (typeof GROUPS)[number]
  items: Insight[]
  bar: number
}) {
  const [expanded, setExpanded] = useState(false)
  const { t } = useI18n()
  const cap = group.cap ?? Number.POSITIVE_INFINITY
  const shown = expanded ? items : items.slice(0, cap)
  const hidden = items.length - shown.length

  return (
    <section className="grid gap-x-12 gap-y-4 @4xl:grid-cols-[17rem_1fr]">
      <div className="@4xl:sticky @4xl:top-20 @4xl:self-start">
        <h2 className="text-title leading-snug font-semibold">
          {t(group.titleKey)} <span className="num font-normal text-haze">{items.length}</span>
        </h2>
        <p className="mt-2 text-small text-haze">
          <NumericText>{t(group.hintKey, { bar: bar.toFixed(1) })}</NumericText>
        </p>
      </div>

      <div className="min-w-0">
        {/* Rows revealed by "show all" ease in instead of popping. */}
        <ul className={cn('divide-y divide-line border-y border-line', expanded && '[&>li:nth-child(n+6)]:animate-[rise_240ms_var(--ease-out)]')}>
          {shown.map((insight) => (
            <InsightRow key={insight.id} insight={insight} />
          ))}
        </ul>

        {hidden > 0 || expanded ? (
          <button
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="mt-2 min-h-11 rounded-full text-small font-semibold text-sky hover:underline"
          >
            <NumericText>
              {expanded ? t('common.collapse') : t('common.showAll', { count: items.length, hidden })}
            </NumericText>
          </button>
        ) : null}

        {group.capNoteKey && hidden > 0 ? (
          <p className="text-micro text-haze">
            <NumericText>{t(group.capNoteKey)}</NumericText>
          </p>
        ) : null}
      </div>
    </section>
  )
}

function InsightRow({ insight }: { insight: Insight }) {
  const session = useSession() as unknown as Session
  const { t, locale } = useI18n()
  const rendered = renderInsight(insight, t, locale)

  return (
    <li className="py-6">
      <p className="text-section leading-snug font-semibold">
        <NumericText>{rendered.title}</NumericText>
      </p>
      <p className="mt-1.5 text-body text-haze">
        <NumericText>{rendered.computedFrom}</NumericText>
      </p>
      <div className="mt-4 flex flex-wrap items-start gap-x-5 gap-y-2">
        {canOpenPath(session, insight.to) ? (
          <ButtonLink to={insight.to} variant={insight.severity === 'critical' ? 'primary' : 'secondary'}>
            {rendered.actionLabel}
          </ButtonLink>
        ) : null}
        <details className="group min-w-0 flex-1 basis-60">
          <summary className="flex min-h-11 w-fit items-center rounded-lg text-small font-semibold text-sky hover:underline">
            {t('insights.formula')}
          </summary>
          <p className="pb-1 text-small text-haze">
            <NumericText>{rendered.formula}</NumericText>
          </p>
        </details>
      </div>
    </li>
  )
}
