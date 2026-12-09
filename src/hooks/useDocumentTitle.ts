import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { getEmployee } from '@/data/employees'
import { useName, useT } from '@/lib/i18n'
import { canViewEmployee, navFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

/** Names the browser tab after the screen, so tabs and screen readers can tell them apart. */
export function useDocumentTitle() {
  const session = useSession() as unknown as Session
  const { pathname } = useLocation()
  const t = useT()
  const name = useName()

  const [, section, id] = pathname.split('/')
  const item = navFor(session).find((entry) => entry.to === `/${section}`)
  // A name goes in the title only for someone this session may look at (§8).
  const person = section === 'employees' && id && canViewEmployee(session, id) ? getEmployee(id) : null

  const screen = person
    ? name(person)
    : section === 'register'
      ? t('register.title')
      : section === 'not-authorized'
        ? t('denied.title')
      : item
        ? t(item.labelKey)
        : null
  const title = screen ? `${screen} · HRADA` : 'HRADA — AI Workforce Intelligence'

  useEffect(() => {
    document.title = title
  }, [title])
}
