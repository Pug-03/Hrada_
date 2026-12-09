import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Route, Routes, useLocation, useNavigationType, type Location } from 'react-router-dom'

import { Layout } from '@/components/Layout'
import { RequireAccess } from '@/components/RequireAccess'
import { markCarried, NavigationKind } from '@/lib/navigation'
import Dashboard from '@/pages/Dashboard'
import EmployeeList from '@/pages/EmployeeList'
import EmployeeProfile from '@/pages/EmployeeProfile'
import Entry from '@/pages/Entry'
import Insights from '@/pages/Insights'
import Learning from '@/pages/Learning'
import NotAuthorized from '@/pages/NotAuthorized'
import NotFound from '@/pages/NotFound'
import Recruit from '@/pages/Recruit'
import Register from '@/pages/Register'
import TeamMatching from '@/pages/TeamMatching'
import Tracking from '@/pages/Tracking'

/**
 * The location being drawn, one step behind the address while the browser
 * carries a pressed avatar to its own page. Every other change is drawn at
 * once: a transition swallows presses while it runs.
 */
function useShownLocation(): Location {
  const location = useLocation()
  const [shown, setShown] = useState(location)
  const latest = useRef(location)
  const moves =
    shown.pathname !== location.pathname &&
    'startViewTransition' in document &&
    document.querySelector('[data-carried]') !== null

  useLayoutEffect(() => {
    latest.current = location
    if (shown === location) return
    if (!moves) {
      setShown(location)
      return
    }
    // Waits a task: flushSync may not run while React is committing this one.
    const transition = document.startViewTransition(
      () => new Promise<void>((done) => setTimeout(() => {
        markCarried(true)
        flushSync(() => setShown(latest.current))
        markCarried(false)
        done()
      })),
    )
    // A faster second press skips the first animation; that is not an error.
    transition.ready.catch(() => {})
    transition.finished.catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location])

  return moves ? shown : location
}

/**
 * Real routes rather than tab state (§2), so role permissions can be enforced
 * at navigation time (§8) and the browser's own back button works.
 */
export default function App() {
  const location = useShownLocation()
  const kind = useNavigationType()

  return (
    <NavigationKind value={kind}>
      <Routes location={location}>
        <Route element={<Layout />}>
          <Route path="/" element={<Entry />} />
          <Route path="/register" element={<Register />} />
          <Route path="/not-authorized" element={<NotAuthorized />} />

          <Route
            path="/dashboard"
            element={
              <RequireAccess screen="dashboard">
                <Dashboard />
              </RequireAccess>
            }
          />
          <Route
            path="/employees"
            element={
              <RequireAccess screen="employees">
                <EmployeeList />
              </RequireAccess>
            }
          />
          <Route
            path="/employees/:id"
            element={
              <RequireAccess screen="employees">
                <EmployeeProfile />
              </RequireAccess>
            }
          />
          <Route
            path="/recruit"
            element={
              <RequireAccess screen="recruit">
                <Recruit />
              </RequireAccess>
            }
          />
          <Route
            path="/team-matching"
            element={
              <RequireAccess screen="team-matching">
                <TeamMatching />
              </RequireAccess>
            }
          />
          <Route
            path="/learning"
            element={
              <RequireAccess screen="learning">
                <Learning />
              </RequireAccess>
            }
          />
          <Route
            path="/tracking"
            element={
              <RequireAccess screen="tracking">
                <Tracking />
              </RequireAccess>
            }
          />
          <Route
            path="/insights"
            element={
              <RequireAccess screen="insights">
                <Insights />
              </RequireAccess>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </NavigationKind>
  )
}
