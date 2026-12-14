import { MessageCircle } from 'lucide-react'
import { use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'

import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useStillWhileResizing } from '@/hooks/useStillWhileResizing'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'
import { arrivedByCarry, NavigationKind } from '@/lib/navigation'
import { navGroupsFor, type NavGroup, type Session } from '@/lib/permissions'
import { useChat } from '@/store/chat'
import { useGuide } from '@/store/guide'
import { useSession } from '@/store/session'

import { Ask } from './Ask'
import { preloadCharts } from './charts/LazyCharts'
import { Guide } from './Guide'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MoreMenu } from './MoreMenu'
import { BottomNav, SideNav, SubNav } from './nav/Navigation'
import { PageError } from './PageError'
import { RoleSwitcher } from './RoleSwitcher'
import { ThemeSwitcher } from './ThemeSwitcher'
import { Dialog } from './ui/Dialog'
import { ErrorBoundary } from './ui/ErrorBoundary'
import { ToastHost } from './ui/Toast'

/**
 * The frame stays mounted while screens change inside it. A bottom bar under
 * 768px; from there a rail of icons, with names beside them once there is
 * room. The question panel stands beside the page from 1280px and opens over
 * it below that.
 */
export function Layout() {
  const session = useSession() as unknown as Session
  const nickname = useSession((s) => s.nickname)
  const groups = navGroupsFor(session)
  const { pathname, key } = useLocation()
  const navigation = use(NavigationKind)
  const t = useT()
  const roomy = useMediaQuery('(min-width: 1280px)')
  const spacious = useMediaQuery('(min-width: 1440px)')
  const { open, setOpen, turns } = useChat()
  useDocumentTitle()
  useStillWhileResizing(() => document.getElementById('content'))

  const signedIn = session.role !== null
  // Until the visitor decides, it stands open where there is room to spare,
  // and on a smaller laptop only beside the overview or a chat already begun.
  const invited = spacious || (roomy && (pathname === '/dashboard' || turns.length > 0))
  const asking = signedIn && (open ?? invited)
  const docked = asking && roomy

  useEffect(() => {
    if (!signedIn) return
    const timer = setTimeout(preloadCharts, 1500)
    return () => clearTimeout(timer)
  }, [signedIn])

  // The panel and its button replace each other, so the keyboard follows.
  const toggleDocked = (next: boolean) => {
    setOpen(next)
    if (roomy) requestAnimationFrame(() => document.getElementById(next ? 'ask-field' : 'ask-open')?.focus())
  }

  // Where each visited page was scrolled to, so going back returns there.
  const places = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    // Restored below instead, because the browser does it before the page is drawn.
    window.history.scrollRestoration = 'manual'
    const remember = () => places.current.set(key, window.scrollY)
    window.addEventListener('scroll', remember, { passive: true })
    return () => window.removeEventListener('scroll', remember)
  }, [key])

  // A new screen starts at its top, and the keyboard starts there with it.
  const previous = useRef({ pathname, key })
  useLayoutEffect(() => {
    const before = previous.current
    if (before.key === key) return
    previous.current = { pathname, key }
    if (navigation === 'POP') {
      const to = places.current.get(key) ?? 0
      let tries = 0
      // The page may still be drawing, and cannot scroll past its own end yet.
      const settle = () => {
        window.scrollTo(0, to)
        if (Math.abs(window.scrollY - to) > 1 && ++tries < 20) frame = requestAnimationFrame(settle)
      }
      let frame = 0
      settle()
      return () => cancelAnimationFrame(frame)
    }
    // Replacing the address is a filter on the same screen, which stays put.
    if (before.pathname !== pathname || navigation === 'PUSH') window.scrollTo(0, 0)
    if (before.pathname === pathname) return
    if (useGuide.getState().step === null && !document.activeElement?.closest('aside, dialog')) {
      document.getElementById('content')?.focus({ preventScroll: true })
    }
  }, [pathname, key, navigation])

  return (
    <div className="flex min-h-dvh">
      <a
        href="#content"
        onClick={(e) => {
          // The router owns the hash, so move focus without changing it.
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-panel focus:px-5 focus:py-3"
      >
        {t('app.skip')}
      </a>

      {signedIn ? <SideNav groups={groups} compact={docked} /> : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header data-locale-keep="top" className="sticky top-0 z-20 bg-ink/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-320 items-center gap-2 px-4 sm:px-8">
            <Link
              to="/"
              className={cn(
                'flex min-h-11 items-center rounded-lg text-section font-bold tracking-tight',
                signedIn && 'md:hidden',
              )}
            >
              HRADA
            </Link>
            {signedIn ? <SubNav groups={groups} className="max-md:hidden" /> : null}
            <div className="ml-auto flex min-w-0 items-center gap-1.5">
              <LanguageSwitcher />
              {signedIn ? (
                <>
                  <RoleSwitcher />
                  <MoreMenu />
                  {docked ? null : (
                    <button
                      id="ask-open"
                      onClick={() => toggleDocked(true)}
                      className="flex h-11 items-center gap-2 rounded-full bg-signal px-5 text-small font-semibold text-on-signal transition-[opacity,scale] duration-200 ease-(--ease-out) hover:opacity-90 active:scale-[0.97] max-md:hidden starting:scale-90 starting:opacity-0"
                    >
                      <MessageCircle size={18} aria-hidden />
                      {t('ask.open')}
                    </button>
                  )}
                </>
              ) : (
                <ThemeSwitcher />
              )}
            </div>
          </div>
        </header>

        <main
          id="content"
          tabIndex={-1}
          className={cn(
            '@container mx-auto w-full max-w-320 flex-1 overflow-x-clip px-4 pt-2 pb-16 sm:px-8 sm:pt-4',
            signedIn && 'max-md:pb-28',
          )}
        >
          {signedIn ? <SubNav groups={groups} className="mb-6 md:hidden" /> : null}
          {signedIn && nickname ? (
            <p className="mb-2 text-small text-haze">{t('app.hello', { name: nickname })}</p>
          ) : null}
          <ErrorBoundary key={pathname} fallback={<PageError />}>
            <PageEnter groups={signedIn ? groups : []} pathname={pathname}>
              <Outlet />
            </PageEnter>
          </ErrorBoundary>
        </main>
      </div>

      {signedIn && roomy ? (
        // Stays mounted so it can slide open and shut; inert while shut.
        <aside aria-label={t('ask.title')} data-open={docked} inert={!docked} className="ask-dock">
          <div className="flex h-full w-92 flex-col">
            <Ask onClose={() => toggleDocked(false)} />
          </div>
        </aside>
      ) : null}
      {signedIn && !roomy ? (
        <Dialog open={asking} onClose={() => setOpen(false)} label={t('ask.title')} className="sheet sheet-tall">
          <Ask onClose={() => setOpen(false)} onFollow={() => setOpen(false)} />
        </Dialog>
      ) : null}

      {signedIn ? (
        <>
          <BottomNav groups={groups} onAsk={() => setOpen(true)} asking={asking && !roomy} />
          <Guide />
        </>
      ) : null}
      <ToastHost />
    </div>
  )
}

/** Where the last page sat in the menu, so the next one knows which way it came from. */
let lastPlace: { group: number; item: number } | null = null

/**
 * Each new page comes in from the way you moved: from below or above when you
 * go down or up the side menu (sideways on a phone, whose menu runs across),
 * from the side when you change tab within a section. Its parts arrive one
 * after another. A page reached inside the avatar's own transition just appears.
 */
function PageEnter({ children, groups, pathname }: { children: ReactNode; groups: NavGroup[]; pathname: string }) {
  // Decided once per page: a later render must not start the entrance.
  const [dir] = useState(() => {
    if (arrivedByCarry()) return null
    const section = `/${pathname.split('/')[1]}`
    const group = groups.findIndex((g) => g.items.some((item) => item.to === section))
    const place = group < 0 ? null : { group, item: groups[group].items.findIndex((item) => item.to === section) }
    const from = lastPlace
    lastPlace = place
    if (!place || !from) return 'none'
    if (place.group !== from.group) return place.group > from.group ? 'next-group' : 'prev-group'
    if (place.item !== from.item) return place.item > from.item ? 'next-tab' : 'prev-tab'
    return 'none'
  })
  return (
    <div className={dir ? 'page-enter' : undefined} data-dir={dir ?? undefined}>
      {children}
    </div>
  )
}
