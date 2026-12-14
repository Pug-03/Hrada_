import { Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { PageHeader } from '@/components/PageHeader'
import { Avatar, carryAvatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Meter } from '@/components/ui/Meter'
import { NumericText } from '@/components/ui/NumericText'
import { skillName } from '@/data/skills'
import { useShortList } from '@/hooks/useShortList'
import { cn } from '@/lib/cn'
import { useI18n, useName } from '@/lib/i18n'
import { visibleEmployees, type Session } from '@/lib/permissions'
import { calcPromotionReadiness, classifyTalent } from '@/lib/scoring'
import { useSession } from '@/store/session'

/** Pick a person. Which people are here at all depends on the role. */
export default function EmployeeList() {
  const session = useSession() as unknown as Session
  const { t } = useI18n()
  const name = useName()
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const employees = useMemo(() => visibleEmployees(session), [session])

  const departments = [...new Set(employees.map((e) => e.department))]
  const department = departments.find((d) => d === params.get('department')) ?? null
  const setDepartment = (next: string | null) => setParams(next ? { department: next } : {}, { replace: true })

  const q = query.trim().toLowerCase()
  const filtered = employees.filter(
    (e) =>
      (!department || e.department === department) &&
      // People look for "who can do SQL" as often as for a name.
      `${e.name} ${e.nameLatin} ${e.title} ${e.department} ${e.skills
        .filter((s) => s.level >= 3)
        .map((s) => skillName(s.skillId))
        .join(' ')}`
        .toLowerCase()
        .includes(q),
  )

  const { shown, short, showAll } = useShortList(filtered, q !== '')

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.employees')}
        summary={
          session.role === 'Employee'
            ? t('employees.hint.self')
            : session.role === 'Manager'
              ? t('employees.hint.team', { department: session.managerDepartment ?? '' })
              : t('employees.hint.all')
        }
      />

      <div className="flex flex-col gap-3">
        <label className="focus-ring-within flex items-center gap-3 rounded-full border border-line-strong bg-panel px-5 transition-[border-color,box-shadow] duration-150">
          <Search size={20} aria-hidden className="shrink-0 text-haze" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('employees.search')}
            placeholder={t('employees.search')}
            className="h-13 w-full min-w-0 bg-transparent text-body outline-none placeholder:text-haze"
          />
        </label>

        {departments.length > 1 ? (
          <div className="chip-slide flex flex-wrap gap-2 [--slide-bg:var(--color-brand)]">
            {[null, ...departments].map((option) => (
              <button
                key={option ?? 'all'}
                onClick={() => setDepartment(option)}
                aria-pressed={department === option}
                className={cn(
                  'min-h-11 rounded-full border-[1.5px] border-text px-5 text-small font-semibold transition-[background-color,color,scale] duration-150 active:scale-[0.97]',
                  department === option ? 'bg-brand text-on-brand' : 'bg-panel-raised hover:bg-line',
                )}
              >
                {option ?? t('employees.all')}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <p className="text-small text-haze" aria-live="polite">
        <NumericText>{t('common.people', { count: filtered.length })}</NumericText>
      </p>

      <dl className="-mt-2 flex flex-wrap gap-x-6 gap-y-1 text-small">
        {(['Core Expert', 'Bridge Member', 'Developing Talent'] as const).map((type) => (
          <div key={type} className="flex gap-1.5">
            <dt className="font-semibold">{t(`talent.type.${type}`)}</dt>
            <dd className="text-haze">{t(`talent.short.${type}`)}</dd>
          </div>
        ))}
      </dl>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title={t('employees.empty.title', { query })} action={t('employees.empty.action')} />
      ) : (
        <ul className="ruled grid [--rule-row:1.25rem] @xl:grid-cols-2 @4xl:grid-cols-3">
          {shown.map((employee) => {
            const talent = classifyTalent(employee)
            const readiness = calcPromotionReadiness(employee)
            const best = [...employee.skills].sort((a, b) => b.level - a.level)[0]
            return (
              <li key={employee.id}>
                <Link
                  to={`/employees/${employee.id}`}
                  onClick={(e) => carryAvatar(e.currentTarget)}
                  className="rule-top flex h-full flex-col border-t border-line-strong py-5 transition-[border-color] duration-200 ease-out hover:border-text"
                >
                  <span className="flex items-center gap-3">
                    <Avatar person={employee} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-body leading-snug font-semibold">{name(employee)}</span>
                      <span className="block text-small leading-snug text-haze">{employee.title}</span>
                    </span>
                  </span>
                  <span className="mt-5 flex items-baseline justify-between gap-3">
                    <span className="text-small font-semibold">{skillName(best.skillId)}</span>
                    <span className="num text-section font-semibold text-sky">{best.level.toFixed(1)}</span>
                  </span>
                  <span className="mt-auto pt-4">
                    <span className="mb-2 flex items-baseline justify-between gap-3 text-micro text-haze">
                      {t('term.readiness')}
                      <span className="num text-text">{Math.round(readiness.score * 100)}%</span>
                    </span>
                    <Meter value={readiness.score} />
                    <span className="mt-3 flex items-center justify-between gap-2 text-micro text-haze">
                      <span>{employee.department}</span>
                      <span className={talent.qualified ? 'font-semibold text-text' : undefined}>
                        {talent.qualified ? t(`talent.type.${talent.type}`) : t('employees.unclassified')}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {short ? (
        <Button className="mt-4 w-full" onClick={showAll}>
          <NumericText>{t('common.showPeople', { count: filtered.length })}</NumericText>
        </Button>
      ) : null}
    </div>
  )
}
