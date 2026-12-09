/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { useLocaleStore } from '@/lib/i18n'
import { canOpenPath } from '@/lib/permissions'
import { generateInsights } from '@/lib/scoring'
import { resetDemo } from '@/store/demo'
import { useDecisions } from '@/store/decisions'
import { useSession } from '@/store/session'

/** The booth-facing problems from the third review round (docs/audit/round3). */
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  resetDemo()
  useLocaleStore.getState().setLocale('en')
  useSession.getState().signInAsHR()
})
afterEach(cleanup)

describe('what a resume sample says about itself', () => {
  it('says the visitor’s file was not read, in the panel too', async () => {
    open('/recruit')
    fireEvent.click(screen.getByRole('button', { name: 'Try a sample resume' }))
    const added = await screen.findByRole('heading', { name: /Kanokwan T\./ }, { timeout: 5000 })
    fireEvent.click(within(added.closest('li')!).getByRole('button', { name: 'Why this match?' }))
    expect(screen.getByRole('dialog').textContent).toContain('No file was read')
  })
})

describe('an action carries what it is about', () => {
  it('points an at-risk insight at the second person, and a gap at its job', () => {
    const insights = generateInsights()
    const sql = insights.find((i) => i.payload.kind === 'at-risk-skill' && i.payload.skillId === 'sql')!
    expect(sql.to).toMatch(/^\/learning\?person=emp-/)
    expect(insights.find((i) => i.kind === 'critical-skill-gap')!.to).toBe('/recruit?job=job-senior-data-analyst')
  })
  it('checks permission by screen, whatever follows it', () => {
    useSession.getState().signInAsCEO()
    expect(canOpenPath(useSession.getState(), '/recruit?job=x')).toBe(false)
    useSession.getState().signInAsHR()
    expect(canOpenPath(useSession.getState(), '/learning?person=x')).toBe(true)
  })
})

describe('sentences that contradicted themselves', () => {
  it('does not tell an Employee their own role is the one allowed', () => {
    useSession.getState().signInAsEmployee('emp-01')
    open('/employees/emp-02')
    const text = screen.getByRole('main').textContent!
    expect(text).toContain('only your own profile')
    expect(text).not.toContain('your current role is Employee')
  })
  it('does not call the same skill both the strongest and the one to develop', () => {
    open('/employees/emp-08')
    expect(screen.getByRole('main').textContent).not.toMatch(/Strongest in Client Handling.*still needs Client Handling/)
  })
})

describe('changing role from the trial', () => {
  it('keeps decisions already made', () => {
    useSession.getState().signInAsGuest()
    useDecisions.getState().decide('c1', 'pass')
    open('/register')
    fireEvent.click(screen.getByRole('button', { name: 'CEO / Business Owner' }))
    expect(useDecisions.getState().decisions).toEqual({ c1: 'pass' })
  })
})
