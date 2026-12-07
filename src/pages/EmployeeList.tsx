import { NumericText } from '@/components/ui/NumericText'
import { PageHeader } from '@/components/PageHeader'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Users } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Num } from '@/components/ui/Num'
import { useI18n, useName } from '@/lib/i18n'
import { visibleEmployees, type Session } from '@/lib/permissions'
import { classifyTalent, calcPromotionReadiness } from '@/lib/scoring'
import { departmentColor, talentColor } from '@/lib/theme'
import { useSession } from '@/store/session'

/** §11 Screen 3 — pick a person. Scope follows §8, so the list itself differs per role. */
export default function EmployeeList() {
  const session = useSession() as unknown as Session
  const { t } = useI18n()
  const name = useName()
  const [query, setQuery] = useState('')
  const [params] = useSearchParams()
  const [department, setDepartment] = useState(params.get('department'))
  const employees = useMemo(() => visibleEmployees(session), [session])

  const departments = [...new Set(employees.map((e) => e.department))]
  const filtered = employees.filter(
    (e) =>
      (!department || e.department === department) &&
      `${e.name} ${e.nameLatin} ${e.title} ${e.department}`.toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div className="space-y-4">
      <div>
        <PageHeader
          title={t('nav.employees')}
          feature="Employee Skill Profile"
          summary={session.role === 'Employee'
            ? t('employees.hint.self')
            : session.role === 'Manager'
              ? t('employees.hint.team', { department: session.managerDepartment ?? '' })
              : t('employees.hint.all')}
        />
      </div>

      <label className="focus-ring-within flex items-center gap-2 rounded-xl border border-haze/50 bg-panel px-4 py-2">
        <Search size={15} className="text-haze" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t('employees.search')}
          placeholder={t('employees.search')}
          className="w-full bg-transparent text-small outline-none placeholder:text-haze/70"
        />
      </label>

      {departments.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setDepartment(null)}
            aria-pressed={department === null}
            className={`min-h-11 rounded-full px-4 text-small font-semibold transition-colors duration-150 ${
              department === null ? 'bg-brand text-on-brand' : 'bg-panel hover:bg-panel-raised'
            }`}
          >
            {t('employees.all')}
          </button>
          {departments.map((option) => (
            <button
              key={option}
              onClick={() => setDepartment(department === option ? null : option)}
              aria-pressed={department === option}
              className={`min-h-11 rounded-full px-4 text-small font-semibold transition-colors duration-150 ${
                department === option ? 'bg-brand text-on-brand' : 'bg-panel hover:bg-panel-raised'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ) : null}
      <p className="text-small text-haze" aria-live="polite">
        <NumericText>{t('common.people', { count: filtered.length })}</NumericText>
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('employees.empty.title', { query })}
          action={t('employees.empty.action')}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((employee) => {
            const talent = classifyTalent(employee)
            const readiness = calcPromotionReadiness(employee)
            return (
              <Link key={employee.id} to={`/employees/${employee.id}`}>
                <Card tone="flat" interactive className="h-full p-5">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-full text-body font-bold text-panel"
                      style={{ backgroundColor: departmentColor(employee.department) }}
                    >
                      {name(employee).slice(0, 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body font-semibold">{name(employee)}</p>
                      <p className="line-clamp-2 text-small text-haze">{employee.title}</p>
                    </div>
                    <Badge tone="muted">{employee.department}</Badge>
                  </div>
                  <p
                    className="mt-3 text-micro font-semibold"
                    style={{ color: talent.qualified ? talentColor[talent.type] : undefined }}
                  >
                    {talent.qualified ? t(`talent.type.${talent.type}`) : t('employees.unclassified')}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between text-micro text-haze">
                    <span>{t('term.readiness')}</span>
                    <Num value={readiness.score * 100} decimals={0} suffix="%" className="text-sky" />
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-panel-raised">
                    <div
                      className="h-full rounded-full bg-sky"
                      style={{ width: `${readiness.score * 100}%` }}
                    />
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
