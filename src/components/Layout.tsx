import { motion, useReducedMotion } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'

import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { navGroupsFor, type Session } from '@/lib/permissions'
import { useSession } from '@/store/session'

import { DemoControls } from './DemoControls'
import { Guide } from './Guide'
import { LanguageSwitcher } from './LanguageSwitcher'
import { BottomNav, NavRail, Sidebar, SubNav } from './nav/Navigation'
import { PageError } from './PageError'
import { RoleSwitcher } from './RoleSwitcher'
import { ThemeSwitcher } from './ThemeSwitcher'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { ToastHost } from './ui/Toast'

/**
 * One navigation per width: a bottom bar under 640px, an icon rail up to
 * 1023px, a sidebar from 1024px. CSS decides which shows. The header's
 * switches are the same at every width.
 */
export function Layout() {
  const session = useSession() as unknown as Session
  const groups = navGroupsFor(session)
  const location = useLocation()
  const reduced = useReducedMotion()
  useDocumentTitle()

  return (
    <div className="flex min-h-screen">
      {/* No role, no nav — the entry screen is its own thing. */}
      {session.role ? (
        <>
          <Sidebar groups={groups} />
          <NavRail groups={groups} />
        </>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-4 py-2.5 sm:px-6">
          <Link to="/" className={`flex min-h-9 items-center text-body font-semibold ${session.role ? 'lg:invisible' : ''}`}>
            HRADA
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {session.role ? <DemoControls /> : null}
            <ThemeSwitcher />
            <LanguageSwitcher />
            {session.role ? <RoleSwitcher /> : null}
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`mx-auto w-full max-w-320 flex-1 px-4 py-6 sm:px-6 ${session.role ? 'pb-24 sm:pb-8' : ''}`}
        >
          {/* Inside <main>, which is keyed by path, so moving on clears the error. */}
          <SubNav groups={groups} />
          <ErrorBoundary fallback={<PageError />}>
            <Outlet />
          </ErrorBoundary>
        </motion.main>
      </div>

      {session.role ? <BottomNav groups={groups} /> : null}
      {session.role ? <Guide /> : null}
      <ToastHost />
    </div>
  )
}
