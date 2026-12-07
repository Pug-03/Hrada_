import { useGuide } from '@/store/guide'
import { useT } from '@/lib/i18n'
import { useEffect } from 'react'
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
/** The shell remounts per route, so the last path is remembered outside it. */
let lastPath: string | null = null

export function Layout() {
  const session = useSession() as unknown as Session
  const groups = navGroupsFor(session)
  const location = useLocation()
  const reduced = useReducedMotion()
  useDocumentTitle()
  const t = useT()
  const nickname = useSession((s) => s.nickname)

  useEffect(() => {
    if (lastPath !== null && lastPath !== location.pathname) {
      window.scrollTo(0, 0)
      if (useGuide.getState().step === null) {
        document.getElementById('content')?.focus({ preventScroll: true })
      }
    }
    lastPath = location.pathname
  }, [location.pathname])

  return (
    <div className="flex min-h-screen">
      <a
        href="#content"
        onClick={(e) => {
          // The router owns the hash, so move focus without changing it.
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-3 focus:py-2"
      >
        {t('app.skip')}
      </a>
      {/* No role, no nav — the entry screen is its own thing. */}
      {session.role ? (
        <>
          <Sidebar groups={groups} />
          <NavRail groups={groups} />
        </>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between max-[359px]:flex-wrap gap-2 border-b border-line/70 bg-ink/90 px-4 py-3 backdrop-blur-md sm:px-8">
          <Link to="/" className={`flex min-h-9 items-center text-section font-bold ${session.role ? 'max-sm:sr-only lg:invisible' : ''}`}>
            HRADA
          </Link>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-1 max-[359px]:flex-wrap sm:gap-2">
            {session.role ? <DemoControls /> : null}
            <ThemeSwitcher />
            <LanguageSwitcher />
            {session.role ? <RoleSwitcher /> : null}
          </div>
        </header>

        <motion.main
          id="content"
          tabIndex={-1}
          key={location.pathname}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0.12 : 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`mx-auto w-full max-w-320 flex-1 px-4 py-6 sm:px-8 sm:py-8 ${session.role ? 'pb-44 sm:pb-40 lg:pb-8' : ''}`}
        >
          {/* Inside <main>, which is keyed by path, so moving on clears the error. */}
          <SubNav groups={groups} />
          {session.role && nickname ? (
            <p className="mb-3 text-small text-haze">{t('app.hello', { name: nickname })}</p>
          ) : null}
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
