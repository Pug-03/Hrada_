/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import App from '@/App'
import { EMPLOYEES } from '@/data/employees'
import { JOBS } from '@/data/jobs'
import { PROJECTS } from '@/data/projects'
import { useLocaleStore } from '@/lib/i18n'
import { generateInsights, generateLearningPath } from '@/lib/scoring'
import { useChat } from '@/store/chat'
import { resetDemo } from '@/store/demo'
import { useLearning } from '@/store/learning'
import { useSession } from '@/store/session'

/** A link opens what it promised: the screen reads the person, skill, job or project from the address. */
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

describe('addresses', () => {
  it('opens a plan for the skill the work is missing', () => {
    const risk = generateInsights().find((i) => i.kind === 'at-risk-skill' && i.to.includes('skill='))!
    const query = new URLSearchParams(risk.to.split('?')[1])
    const person = EMPLOYEES.find((e) => e.id === query.get('person'))!
    const path = generateLearningPath(person, undefined, query.get('skill') as never)
    open(risk.to)
    expect(path.targetSkill).toBe(query.get('skill'))
    expect(screen.getByText(`This plan is built for ${path.targetSkillName}, which the work needs`)).toBeTruthy()
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe(person.id)
  })

  it('opens the job and the project named in the address', () => {
    open(`/recruit?job=${JOBS[1].id}`)
    expect(screen.getByRole('button', { pressed: true, name: new RegExp(JOBS[1].title) })).toBeTruthy()
    cleanup()
    open(`/team-matching?project=${PROJECTS[1].id}`)
    expect(screen.getByRole('button', { pressed: true, name: new RegExp(PROJECTS[1].name) })).toBeTruthy()
  })

  it('goes from the team table to one person', () => {
    open('/tracking')
    fireEvent.click(within(screen.getByRole('table')).getAllByRole('link')[0])
    expect(screen.getByRole('button', { pressed: true, name: 'Individual' })).toBeTruthy()
  })

  it('finds people by a skill they have', () => {
    open('/employees')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'sql' } })
    expect(within(screen.getByRole('main')).getAllByRole('link', { name: /Piya S\./ }).length).toBe(1)
  })

  it('counts progress on a skill plan in the progress screens', () => {
    const plan = '/learning?person=emp-11&skill=ai-tools'
    open(plan)
    fireEvent.click(screen.getAllByRole('button', { name: /^Mark .* as complete$/ })[0])
    cleanup()
    open('/tracking?person=emp-11')
    expect(screen.getAllByText((_, node) => /^AI Tools plan: /.test(node?.textContent ?? '')).length).toBeGreaterThan(0)
    expect(useLearning.getState().focus['emp-11']).toBe('ai-tools')
  })

  it('keeps the person between the plan and the progress tabs', () => {
    open('/learning?person=emp-08')
    const tabs = screen.getAllByRole('navigation', { name: 'In this section' })[0]
    const hrefs = within(tabs).getAllByRole('link').map((a) => a.getAttribute('href'))
    expect(hrefs.every((href) => href?.endsWith('?person=emp-08'))).toBe(true)
  })
})

describe('the chat', () => {
  it('is empty for the next visitor', () => {
    useChat.getState().add('SQL', [])
    useSession.getState().signInAsGuest()
    useChat.getState().add('SQL', [])
    open('/register')
    fireEvent.click(screen.getByRole('button', { name: /^HR/ }))
    expect(useChat.getState().turns).toEqual([])
  })
})
