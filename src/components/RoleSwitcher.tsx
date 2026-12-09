import { ChevronDown, Search } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { EMPLOYEES, ORG } from '@/data/employees'
import type { Department, Employee } from '@/data/types'
import { useName, useT } from '@/lib/i18n'
import { menuEdge } from '@/lib/menuEdge'
import { homeFor } from '@/lib/permissions'
import { useSession } from '@/store/session'

import { Menu } from './ui/Dialog'

/** Names are cheap to precompute once; the popover re-filters on every keystroke. */
const EMPLOYEES_BY_DEPARTMENT: Record<Department, Employee[]> = ORG.departments.reduce(
  (acc, department) => {
    acc[department] = EMPLOYEES.filter((e) => e.department === department)
    return acc
  },
  {} as Record<Department, Employee[]>,
)

/** How many names show per department before collapsing behind a count. */
const SAMPLE_SIZE = 4
const SEARCH_RESULT_LIMIT = 20

/**
 * §8 / §11 Screen 1 — switching role re-routes rather than re-styling. The new
 * role lands on its own home screen, so an Employee never sits on a URL their
 * role cannot open.
 */
export function RoleSwitcher() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [expandedDept, setExpandedDept] = useState<Department | null>(null)
  const button = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const session = useSession()
  const t = useT()
  const name = useName()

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const label =
    session.role === 'Manager'
      ? `Manager · ${session.managerDepartment}`
      : session.role === 'Employee'
        ? `Employee · ${name(EMPLOYEES.find((e) => e.id === session.employeeId) ?? EMPLOYEES[0])}`
        : (session.role ?? t('role.choose'))

  const go = (fn: () => void) => {
    fn()
    setOpen(false)
    // Read the store after the update so the redirect matches the new role.
    setTimeout(() => navigate(homeFor(useSession.getState())), 0)
  }

  return (
    <>
      <button
        ref={button}
        onClick={() => {
          menuEdge(button.current)
          setOpen(true)
        }}
        aria-haspopup="dialog"
        className="flex h-11 min-w-0 items-center gap-1.5 rounded-full bg-panel px-4 text-small font-semibold transition-colors duration-150 hover:bg-panel-raised"
      >
        <span className="sr-only">{t('role.switch')}</span>
        <span className="max-w-24 truncate sm:max-w-56">{label}</span>
        <ChevronDown size={16} aria-hidden className="shrink-0 text-haze" />
      </button>

      <Menu open={open} onClose={() => setOpen(false)} label={t('role.choose')}>
              <Group label={t('role.groupOrg')}>
                <Item onClick={() => go(useSession.getState().signInAsHR)}>{t('role.hr')}</Item>
                <Item onClick={() => go(useSession.getState().signInAsCEO)}>{t('role.ceo')}</Item>
              </Group>
              <Group label={t('role.groupManager')}>
                {ORG.departments.map((department) => (
                  <Item
                    key={department}
                    onClick={() => go(() => useSession.getState().signInAsManager(department as Department))}
                  >
                    {department}
                  </Item>
                ))}
              </Group>
              <Group label={t('role.groupEmployee')}>
                <label className="focus-ring-within mx-1 mb-2 flex items-center gap-2 rounded-full border border-line-strong bg-panel px-4">
                  <Search size={16} aria-hidden className="shrink-0 text-haze" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label={t('register.search')}
                    placeholder={t('register.search')}
                    className="h-11 w-full bg-transparent text-small outline-none placeholder:text-haze/70"
                  />
                </label>

                {matches ? (
                  <div>
                    {matches.length === 0 ? (
                      <p className="px-2 py-2 text-micro text-haze">
                        {t('role.noMatches', { query })}
                      </p>
                    ) : (
                      <>
                        {matches.slice(0, SEARCH_RESULT_LIMIT).map((employee) => (
                          <Item
                            key={employee.id}
                            onClick={() => go(() => useSession.getState().signInAsEmployee(employee.id))}
                          >
                            {name(employee)}
                            <span className="text-haze"> · {employee.title}</span>
                          </Item>
                        ))}
                        {matches.length > SEARCH_RESULT_LIMIT ? (
                          <p className="px-2 py-1.5 text-micro text-haze">
                            {t('role.showMore', { count: matches.length - SEARCH_RESULT_LIMIT })}
                          </p>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : (
                  <div>
                    {ORG.departments.map((department) => {
                      const members = EMPLOYEES_BY_DEPARTMENT[department]
                      const isExpanded = expandedDept === department
                      return (
                        <div key={department}>
                          <button
                            onClick={() => setExpandedDept(isExpanded ? null : department)}
                            className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-left text-small transition-colors duration-150 hover:bg-panel-raised"
                            aria-expanded={isExpanded}
                          >
                            <span>{department}</span>
                            <span className="flex items-center gap-1 text-micro text-haze">
                              <span className="num">{members.length}</span>
                              <ChevronDown
                                size={12}
                                className={`transition-transform duration-150 ${isExpanded ? 'rotate-180' : ''}`}
                              />
                            </span>
                          </button>
                          {isExpanded ? (
                            <div className="pb-1">
                              {members.map((employee) => (
                                <Item
                                  key={employee.id}
                                  onClick={() => go(() => useSession.getState().signInAsEmployee(employee.id))}
                                >
                                  <span className="pl-2">{name(employee)}</span>
                                  <span className="text-haze"> · {employee.title}</span>
                                </Item>
                              ))}
                            </div>
                          ) : (
                            <p className="truncate px-3 pb-2 text-micro text-haze">
                              {members
                                .slice(0, SAMPLE_SIZE)
                                .map((e) => name(e))
                                .join(', ')}
                              {members.length > SAMPLE_SIZE
                                ? ` ${t('role.showMore', { count: members.length - SAMPLE_SIZE })}`
                                : ''}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </Group>
      </Menu>
    </>
  )
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line py-2 last:border-0">
      <p className="px-3 py-1 text-micro font-semibold text-haze">{label}</p>
      {children}
    </div>
  )
}

function Item({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="block min-h-11 w-full truncate rounded-xl px-3 py-2 text-left text-small transition-colors duration-150 hover:bg-panel-raised"
    >
      {children}
    </button>
  )
}
