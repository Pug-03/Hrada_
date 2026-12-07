/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useLocaleStore } from '@/lib/i18n'

import { lazyChart } from './lazyChart'

beforeEach(() => useLocaleStore.getState().setLocale('en'))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('lazyChart', () => {
  it('renders the chart once its code has loaded', async () => {
    const Chart = lazyChart(async () => ({ default: () => <p>loaded chart</p> }), 220)
    render(<Chart />)

    expect(await screen.findByText('loaded chart')).toBeTruthy()
  })

  it('keeps the rest of the screen when the chart code fails to load', async () => {
    // React reports caught errors to the console; that noise is expected here.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Chart = lazyChart<object>(() => Promise.reject(new Error('offline')), 220)
    render(
      <>
        <h1>Dashboard</h1>
        <Chart />
      </>,
    )

    expect(await screen.findByText('Could not load the chart. Reload the page to try again.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy()
  })
})
