/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { useLocaleStore } from '@/lib/i18n'
import { resetDemo } from '@/store/demo'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

/** Regressions for the visual review rounds. */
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

describe('the team progress table', () => {
  it('leaves out a column that is zero for everyone', () => {
    useLearning.getState().reset()
    open('/tracking')
    fireTeam()
    const table = screen.getByRole('table')
    expect(within(table).queryByRole('columnheader', { name: 'Engagement' })).toBeNull()
    expect(within(table).queryByRole('columnheader', { name: 'Skill Completion' })).toBeNull()
    expect(within(table).getByRole('columnheader', { name: 'Workload' })).toBeTruthy()
  })
})

function fireTeam() {
  const team = screen.queryByRole('button', { name: 'Team' })
  team?.click()
}
