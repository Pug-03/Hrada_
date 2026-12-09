import { ChevronDown, Search } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'

import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { NumericText } from '@/components/ui/NumericText'
import { EMPLOYEES, ORG } from '@/data/employees'
import type { Department, Employee } from '@/data/types'
import { useI18n, useName } from '@/lib/i18n'
import { homeFor } from '@/lib/permissions'
import { useChat } from '@/store/chat'
import { useGuide } from '@/store/guide'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

const EMPLOYEES_BY_DEPARTMENT: Record<Department, typeof EMPLOYEES> = ORG.departments.reduce(
  (acc, department) => {
    acc[department] = EMPLOYEES.filter((e) => e.department === department)
    return acc
  },
  {} as Record<Department, typeof EMPLOYEES>,
)

/**
 * Simulated registration: a nickname and a role, kept on this device. No email
 * or password is asked for, because nothing here could protect them.
 */
export default function Register() {
  const navigate = useNavigate()
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const [nickname, setNickname] = useState('')

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return null
    return EMPLOYEES.filter(
      (e) =>
        e.name.includes(q) ||
        e.nameLatin.toLowerCase().includes(q) ||
        e.title.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q),
    )
  }, [query])

  const enter = (fn: () => void) => {
    // Changing role keeps what was decided. The trial's example data and its chat go.
    if (useSession.getState().isGuest) {
      useGuide.getState().close()
      useLearning.getState().reset()
      useChat.getState().reset()
    }
    fn()
    useSession.getState().register(nickname)
    navigate(homeFor(useSession.getState()))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-12 py-6 sm:py-10">
      <header>
        <h1 className="text-display leading-[1.2] font-semibold tracking-[-0.02em]">{t('register.title')}</h1>
        <p className="mt-3 text-body text-haze">{t('register.simulated')}</p>
        <label htmlFor="nickname" className="mt-8 block text-small font-semibold">
          {t('register.nickname')}
        </label>
        <input
          id="nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          autoComplete="nickname"
          maxLength={30}
          className="focus-ring mt-2 h-13 w-full max-w-sm rounded-full border border-line-strong bg-panel px-5 text-body outline-none"
        />
      </header>

      <section aria-labelledby="pick-role">
        <h2 id="pick-role" className="text-title font-semibold">
          {t('register.pickRole')}
        </h2>
        <p className="mt-1 text-small text-haze">
          <NumericText>{`${ORG.name}, ${t('app.headcount', { count: ORG.totalHeadcount })}`}</NumericText>
        </p>

        <div className="mt-6 divide-y divide-line border-y border-line">
          <RoleChoice title={t('entry.org.title')} hint={t('entry.org.hint')}>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => enter(useSession.getState().signInAsHR)}>
                {t('role.hr')}
              </Button>
              <Button onClick={() => enter(useSession.getState().signInAsCEO)}>{t('role.ceo')}</Button>
            </div>
            <p className="mt-3 text-small text-haze">{t('entry.org.note')}</p>
          </RoleChoice>

          <RoleChoice title={t('entry.manager.title')} hint={t('entry.manager.hint')}>
            <div className="flex flex-wrap gap-2">
              {ORG.departments.map((department) => (
                <Button
                  key={department}
                  onClick={() => enter(() => useSession.getState().signInAsManager(department as Department))}
                >
                  {department}
                </Button>
              ))}
            </div>
          </RoleChoice>

          <RoleChoice title={t('entry.employee.title')} hint={t('entry.employee.hint')}>
            <label className="focus-ring-within flex items-center gap-3 rounded-full border border-line-strong bg-panel px-5">
              <Search size={20} aria-hidden className="shrink-0 text-haze" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={t('register.search')}
                placeholder={t('register.search')}
                className="h-13 w-full min-w-0 bg-transparent text-body outline-none placeholder:text-haze"
              />
            </label>

            {matches ? (
              matches.length === 0 ? (
                <p className="mt-4 text-small text-haze">{t('role.noMatches', { query })}</p>
              ) : (
                <People people={matches} onPick={enter} />
              )
            ) : (
              <div className="mt-3 divide-y divide-line">
                {ORG.departments.map((department) => (
                  <details key={department} name="department" className="group">
                    <summary className="flex min-h-13 items-center justify-between gap-3 rounded-lg text-body font-semibold">
                      {department}
                      <span className="flex items-center gap-2 text-small font-normal text-haze">
                        <NumericText>
                          {t('common.people', { count: EMPLOYEES_BY_DEPARTMENT[department].length })}
                        </NumericText>
                        <ChevronDown
                          size={18}
                          aria-hidden
                          className="transition-[rotate] duration-200 ease-out group-open:rotate-180"
                        />
                      </span>
                    </summary>
                    <People people={EMPLOYEES_BY_DEPARTMENT[department]} onPick={enter} />
                  </details>
                ))}
              </div>
            )}
          </RoleChoice>
        </div>
      </section>
    </div>
  )
}

function RoleChoice({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-4 py-8 sm:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h3 className="text-section leading-snug font-semibold">{title}</h3>
        <p className="mt-1 text-small text-haze">{hint}</p>
      </div>
      <div>{children}</div>
    </div>
  )
}

function People({ people, onPick }: { people: Employee[]; onPick: (fn: () => void) => void }) {
  const name = useName()
  return (
    <ul className="pt-2 pb-4">
      {people.map((employee) => (
        <li key={employee.id}>
          <button
            onClick={() => onPick(() => useSession.getState().signInAsEmployee(employee.id))}
            className="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-field px-3 py-2 text-left transition-colors duration-150 hover:bg-panel-raised"
          >
            <Avatar person={employee} />
            <span className="min-w-0">
              <span className="block text-body leading-snug font-semibold">{name(employee)}</span>
              <span className="block text-small leading-snug text-haze">{employee.title}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
