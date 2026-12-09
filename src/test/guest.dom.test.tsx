/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { useLocaleStore } from '@/lib/i18n'
import { resetDemo } from '@/store/demo'
import { useDecisions } from '@/store/decisions'
import { useGuide } from '@/store/guide'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'
import { useTheme } from '@/store/theme'

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  resetDemo()
  useLocaleStore.getState().setLocale('en')
})
afterEach(cleanup)

describe('the first screen', () => {
  it('takes a visitor into the product with one press, as HR, with example data', async () => {
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Try it now' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Nobody is at the AI Tools level the work needs' })).toBeTruthy()
    expect(useSession.getState()).toMatchObject({ role: 'HR', isGuest: true })
    expect(Object.keys(useLearning.getState().completed).length).toBeGreaterThan(3)
  })

  it('offers registration second, and says it is simulated', async () => {
    open('/')
    fireEvent.click(screen.getByRole('link', { name: 'Register' }))
    expect(await screen.findByText(/Simulated registration/)).toBeTruthy()
  })

  it('lets someone register with no nickname', async () => {
    open('/register')
    fireEvent.click(screen.getByRole('button', { name: 'HR / HR Manager' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Nobody is at the AI Tools level the work needs' })).toBeTruthy()
    expect(useSession.getState()).toMatchObject({ isGuest: false, nickname: '' })
  })

  it('remembers a nickname', () => {
    open('/register')
    fireEvent.change(screen.getByLabelText(/Nickname/), { target: { value: '  Ploy ' } })
    fireEvent.click(screen.getByRole('button', { name: 'CEO / Business Owner' }))
    expect(useSession.getState().nickname).toBe('Ploy')
  })
})

describe('start again for the next visitor', () => {
  it('asks first, then clears everything but theme and language', async () => {
    useSession.getState().signInAsGuest()
    useDecisions.getState().decide('c1', 'reject')
    useTheme.getState().setTheme('dark')
    open('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }))
    expect(useSession.getState().role).toBe('HR')
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }))

    expect(await screen.findByRole('button', { name: 'Try it now' })).toBeTruthy()
    expect(useSession.getState().role).toBeNull()
    expect(useDecisions.getState().decisions).toEqual({})
    expect(useTheme.getState().theme).toBe('dark')
    useTheme.getState().setTheme('light')
  })
})

describe('the guide', () => {
  const guide = () => screen.queryByRole('region', { name: 'Guided tour' })

  it('starts for a guest and walks five steps', async () => {
    open('/')
    fireEvent.click(screen.getByRole('button', { name: 'Try it now' }))
    expect(await screen.findByRole('region', { name: 'Guided tour' })).toBeTruthy()
    for (let step = 1; step < 5; step++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    }
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect(useGuide.getState().step).toBeNull()
  })

  it('closes on Escape and can be started again', () => {
    useSession.getState().signInAsGuest()
    useGuide.getState().start()
    open('/dashboard')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(useGuide.getState().step).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show the tour' }))
    expect(useGuide.getState().step).toBe(0)
  })

  it('closes when the role changes, so it never points at a forbidden screen', () => {
    useSession.getState().signInAsGuest()
    useGuide.getState().start()
    useSession.getState().signInAsEmployee('emp-01')
    expect(useGuide.getState().step).toBeNull()
  })

  it('does not appear for someone who registered', () => {
    useSession.getState().signInAsHR()
    open('/dashboard')
    expect(guide()).toBeNull()
  })
})
