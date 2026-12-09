/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { getEmployee } from '@/data/employees'
import { useLocaleStore } from '@/lib/i18n'
import { useSession } from '@/store/session'

/**
 * §8 — a Manager sees performance and workload for their own team only. Team
 * Matching proposes people from the whole company, so it has to hold that line
 * itself.
 */
beforeEach(() => useLocaleStore.getState().setLocale('en'))
afterEach(cleanup)

async function proposeSixForProductAnalytics() {
  const view = render(
    <MemoryRouter initialEntries={['/team-matching']}>
      <App />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: /Product Analytics Revamp/ }))
  for (let i = 0; i < 3; i++) {
    fireEvent.click(screen.getByRole('button', { name: /larger|increase|add/i }))
  }
  await waitFor(() => expect(screen.getByRole('heading', { name: /^Piya S\./ })).toBeTruthy(), { timeout: 5000 })
  return view
}

describe('Team Matching for a Manager of another department', () => {
  it('names the proposed person but shows none of their workload or work items', async () => {
    useSession.getState().signInAsManager('Sales')
    const { container } = await proposeSixForProductAnalytics()
    const piya = getEmployee('emp-02')
    const card = screen.getByRole('heading', { name: /^Piya S\./ }).closest('li')!

    expect(card.textContent).not.toContain(`${piya.workload}%`)
    for (const item of piya.activeWork ?? []) {
      expect(container.textContent).not.toContain(item.project)
    }
    expect(card.querySelector('button')).toBeNull()
  })

  it('still shows HR the same details', async () => {
    useSession.getState().signInAsHR()
    await proposeSixForProductAnalytics()
    const card = screen.getByRole('heading', { name: /^Piya S\./ }).closest('li')!

    expect(card.textContent).toContain(`${getEmployee('emp-02').workload}%`)
    expect(card.querySelector('button')).not.toBeNull()
  })
})

describe('B4 no button leads to a screen the role cannot open', () => {
  const open = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )

  it('offers a Manager no link to hiring from Team Matching', async () => {
    useSession.getState().signInAsManager('Sales')
    const { container } = open('/team-matching')
    await waitFor(() => expect(container.textContent).toMatch(/Why this person|visible to HR/), { timeout: 4000 })
    expect(container.querySelector('main a[href^="/recruit"]')).toBeNull()
  })

  it('offers a CEO no insight action they cannot follow', () => {
    useSession.getState().signInAsCEO()
    const { container } = open('/insights')
    for (const card of container.querySelectorAll('main li button[aria-expanded]')) fireEvent.click(card)
    for (const path of ['/recruit', '/learning', '/team-matching']) {
      expect(container.querySelector(`main a[href^="${path}"]`), path).toBeNull()
    }
  })
})
