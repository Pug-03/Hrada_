/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '@/App'
import { translate, useLocaleStore } from '@/lib/i18n'
import { resetDemo } from '@/store/demo'
import { useDecisions } from '@/store/decisions'
import { useGuide } from '@/store/guide'
import { useLearning } from '@/store/learning'
import { useResumes } from '@/store/resumes'
import { useSession } from '@/store/session'

/** Regressions for the second review round (docs/audit/round2). */
const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
const h1 = (name: string) => screen.findByRole('heading', { level: 1, name }, { timeout: 4000 })
const main = () => within(screen.getByRole('main'))

beforeEach(() => {
  resetDemo()
  useLocaleStore.getState().setLocale('en')
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the tour does not hold the visitor', () => {
  it('lets them go elsewhere while it is open, and stay there', async () => {
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Try it now' }))
    await h1('Nobody is at the AI Tools level the work needs')
    fireEvent.click(screen.getAllByRole('link', { name: 'Hiring' })[0])
    await h1('Hiring')
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(screen.getByRole('heading', { level: 1, name: 'Hiring' })).toBeTruthy()
    expect(useGuide.getState().step).toBe(0)
  })

  it('ends on the person whose learning did not move', async () => {
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Try it now' }))
    // One press per screen, as a person would: wait for each to arrive.
    for (const arrived of ['Nobody is at the AI Tools level the work needs', 'Jenjira W.', 'Hiring', 'Build a team']) {
      await h1(arrived)
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
    await h1('Development plan')
    expect(await screen.findAllByText(/Moved only/)).not.toHaveLength(0)
  })

  it('is offered only to the role that can open every step', () => {
    useSession.getState().signInAsGuest()
    useSession.getState().signInAsManager('Sales')
    open('/dashboard')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    expect(screen.getByRole('button', { name: 'Start over' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Show the tour' })).toBeNull()
  })
})

describe('registration and roles', () => {
  it('greets a registered visitor by nickname', () => {
    useSession.getState().signInAsHR()
    useSession.getState().register('Ploy')
    open('/dashboard')
    expect(screen.getByText(/Hello, Ploy/)).toBeTruthy()
  })

  it('sends "choose another role" to the role pickers', async () => {
    useSession.getState().signInAsCEO()
    open('/recruit')
    fireEvent.click(screen.getByRole('link', { name: 'Choose another role' }))
    await h1('Register')
  })

  it('does not wipe decisions when someone only changes role', () => {
    useSession.getState().signInAsHR()
    useDecisions.getState().decide('c1', 'reject')
    open('/register')
    fireEvent.click(screen.getByRole('button', { name: 'CEO / Business Owner' }))
    expect(useDecisions.getState().decisions).toEqual({ c1: 'reject' })
  })

  it('asks before "Try it now" throws away decisions already made', () => {
    useDecisions.getState().decide('c1', 'reject')
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Try it now' }))
    expect(useDecisions.getState().decisions).toEqual({ c1: 'reject' })
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }))
    expect(useDecisions.getState().decisions).toEqual({})
  })
})

describe('bad values inside stored state', () => {
  it('drops learning entries that are not lists and candidates that are not candidates', () => {
    const learning = useLearning.persist.getOptions().merge!(
      { completed: { 'emp-01': 5, 'emp-02': ['x'] }, started: {} },
      useLearning.getState(),
    ) as ReturnType<typeof useLearning.getState>
    expect(learning.completed).toEqual({ 'emp-02': ['x'] })

    const resumes = useResumes.persist.getOptions().merge!(
      { candidates: [null, { id: 'a' }] },
      useResumes.getState(),
    ) as ReturnType<typeof useResumes.getState>
    expect(resumes.candidates).toEqual([])
  })
})

describe('getting around', () => {
  beforeEach(() => useSession.getState().signInAsHR())

  it('has a skip link to the content', () => {
    open('/dashboard')
    expect(screen.getByRole('link', { name: 'Skip to content' }).getAttribute('href')).toBe('#content')
  })

  it('starts each screen at the top', async () => {
    const scroll = vi.fn()
    window.scrollTo = scroll
    open('/dashboard')
    scroll.mockClear()
    fireEvent.click(screen.getAllByRole('link', { name: 'Hiring' })[0])
    await h1('Hiring')
    expect(scroll).toHaveBeenCalledWith(0, 0)
  })

  it('says a mistyped address does not exist, not that it is forbidden', () => {
    open('/typo-route')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeTruthy()
  })

  it('tells assistive technology which language the page is in', () => {
    open('/dashboard')
    expect(document.documentElement.lang).toBe('en')
    useLocaleStore.getState().setLocale('th')
    expect(document.documentElement.lang).toBe('th')
  })

  it('closes the start-over question with Escape', () => {
    open('/dashboard')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('labels the people search and filters by department', () => {
    open('/employees')
    expect(screen.getByRole('searchbox', { name: /Search/ })).toBeTruthy()
    fireEvent.click(main().getByRole('button', { name: 'Data' }))
    expect(screen.getByRole('main').textContent).toContain('8 people')
  })
})

describe('what is on the screen is true and reachable', () => {
  beforeEach(() => useSession.getState().signInAsHR())

  it('links every item on the overview to where it can be acted on', () => {
    open('/dashboard')
    expect(main().getByRole('link', { name: 'See open roles' }).getAttribute('href')).toContain('/recruit?job=')
    const others = within(main().getByRole('region', { name: 'Also worth a look' }))
    const links = others.getAllByRole('listitem').map((item) => within(item).getByRole('link').getAttribute('href'))
    expect(links).toHaveLength(4)
    for (const href of links) expect(href).toMatch(/person=.+&skill=|employees\//)
  })

  it('shows each insight’s action without opening it first', () => {
    open('/insights')
    expect(main().getAllByRole('link', { name: 'See open roles' }).length).toBeGreaterThan(0)
  })

  it('does not call a low score high', () => {
    expect(translate('en', 'recruit.criticalWarning', { threshold: '1.0', gaps: 'x' })).not.toMatch(/high/i)
    expect(translate('th', 'recruit.criticalWarning', { threshold: '1.0', gaps: 'x' })).not.toContain('คะแนนรวมสูง')
  })

  it('marks a candidate added from a resume as simulated', async () => {
    open('/recruit')
    fireEvent.click(screen.getByRole('button', { name: 'Try a sample resume' }))
    const added = await screen.findByRole('heading', { name: /Kanokwan T\./ }, { timeout: 5000 })
    expect(within(added.closest('li')!).getByText('Simulated sample')).toBeTruthy()
  })

  it('keeps growth and unproven learning on the narrow progress cards', () => {
    open('/tracking')
    const cards = main().getAllByRole('list')[0]
    expect(cards.textContent).toContain('Growth / month')
  })

  it('moves focus into an explanation panel and back out', async () => {
    open('/recruit')
    const why = await screen.findAllByRole('button', { name: 'Why this match?' }, { timeout: 4000 })
    why[0].focus()
    fireEvent.click(why[0])
    const panel = screen.getByRole('dialog')
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true))
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(document.activeElement).toBe(why[0]))
  })

  it('has no broken Thai left by term substitution', () => {
    for (const phrase of ['Critical ทักษะ', 'ที่ยังขาด ของ', 'คนที่ ความพร้อม', 'ต้องมี ครบ', 'ต้องมี กลุ่ม']) {
      const found = Object.values(
        // The whole Thai dictionary, so a new string cannot reintroduce one.
        dictionary,
      ).filter((value) => value.includes(phrase))
      expect(found, phrase).toEqual([])
    }
  })
})

import { th as dictionary } from '@/lib/i18n/th'
