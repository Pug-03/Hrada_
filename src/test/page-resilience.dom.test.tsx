/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '@/App'
import { Layout } from '@/components/Layout'
import { useLocaleStore } from '@/lib/i18n'
import { useSession } from '@/store/session'

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  useLocaleStore.getState().setLocale('en')
  useSession.getState().signInAsHR()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('a screen that throws', () => {
  it('shows a recovery message and keeps the navigation', () => {
    // React reports caught errors to the console; that noise is expected here.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Broken = (): never => {
      throw new Error('boom')
    }
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Broken />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('alert').textContent).toContain('This screen could not be shown')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'AI Recruit' }).length).toBeGreaterThan(0)
  })
})

describe('the browser tab title', () => {
  it.each([
    ['/', 'HRADA — AI Workforce Intelligence'],
    ['/dashboard', 'Workforce Dashboard · HRADA'],
    ['/recruit', 'AI Recruit · HRADA'],
    ['/employees/emp-01', 'Jenjira W. · HRADA'],
  ])('names the screen at %s', (path, title) => {
    open(path)
    expect(document.title).toBe(title)
  })
})
