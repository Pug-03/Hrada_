/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { useLocaleStore } from '@/lib/i18n'
import { navGroupsFor } from '@/lib/permissions'
import { useSession } from '@/store/session'

/**
 * Five groups over the same screens. The bottom bar stands in for the sidebar
 * on a phone; which one is visible is CSS, so only content is tested here.
 */
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}
const session = () => useSession.getState()

beforeEach(() => {
  useLocaleStore.getState().setLocale('en')
  session().signInAsHR()
})
afterEach(cleanup)

describe('the five groups', () => {
  it('gives HR all five, in order', () => {
    expect(navGroupsFor(session()).map((g) => g.key)).toEqual(['overview', 'people', 'hiring', 'teams', 'growth'])
  })
  it('gives an Employee only the groups with a screen they may open', () => {
    session().signInAsEmployee('emp-01')
    expect(navGroupsFor(session()).map((g) => g.key)).toEqual(['people', 'growth'])
  })
  it('shows a bottom bar with the current group marked', () => {
    renderAt('/tracking')
    // Sidebar, rail and bar are all in the DOM; the bar is last.
    const bar = within(screen.getAllByRole('navigation', { name: 'Main sections' }).at(-1)!)
    expect(bar.getAllByRole('link')).toHaveLength(5)
    expect(bar.getByRole('link', { name: 'Growth' }).getAttribute('aria-current')).toBe('page')
  })
  it('offers the other screens of the group as tabs', () => {
    renderAt('/tracking')
    const tabs = within(screen.getAllByRole('navigation', { name: 'In this section' })[0])
    expect(tabs.getByRole('link', { name: 'Development plan' })).toBeTruthy()
  })
  it('keeps language, theme and role switches in the header on every width (B21)', () => {
    renderAt('/dashboard')
    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('group', { name: 'Language' })).toBeTruthy()
    expect(header.getByRole('button', { name: /HR/ })).toBeTruthy()
    fireEvent.click(header.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeTruthy()
  })
  it('has no bottom bar before anyone has signed in', () => {
    session().signOut()
    renderAt('/')
    expect(screen.queryAllByRole('navigation', { name: 'Main sections' })).toHaveLength(0)
  })
})
