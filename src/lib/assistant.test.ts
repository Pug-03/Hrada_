import { describe, expect, it } from 'vitest'

import { EMPLOYEES } from '@/data/employees'

import { answer, suggestions } from './assistant'
import { translate, type Locale } from './i18n'
import type { Session } from './permissions'
import { generateInsights, isOverloaded, personToGrow, rankCandidates, selectTeam, skillLevelOf } from './scoring'
import { CANDIDATES } from '@/data/candidates'
import { JOBS } from '@/data/jobs'
import { PROJECTS } from '@/data/projects'

const HR: Session = { role: 'HR', managerDepartment: null, employeeId: null }
const CEO: Session = { role: 'CEO', managerDepartment: null, employeeId: null }
const SALES: Session = { role: 'Manager', managerDepartment: 'Sales', employeeId: null }
const ONE: Session = { role: 'Employee', managerDepartment: null, employeeId: 'emp-08' }

const context = (session: Session, locale: Locale = 'th') => ({
  session,
  locale,
  t: ((key, params) => translate(locale, key, params)) as Parameters<typeof answer>[1]['t'],
})
const ask = (question: string, session = HR, locale: Locale = 'th') => answer(question, context(session, locale))

describe('answers come from the data', () => {
  it('names the strongest person in a skill, with their real level', () => {
    const best = [...EMPLOYEES].sort((a, b) => skillLevelOf(b, 'sql') - skillLevelOf(a, 'sql'))[0]
    const reply = ask('ใครเก่ง SQL')
    expect(reply.text).toContain(best.name)
    expect(reply.rows?.[0]).toMatchObject({ id: best.id, value: skillLevelOf(best, 'sql').toFixed(1) })
  })

  it('never proposes the missing person as their own replacement', () => {
    const reply = ask('ถ้า ปิยะ ส. ไม่อยู่ ใครทำ SQL แทนได้')
    expect(reply.rows?.map((r) => r.id)).not.toContain('emp-02')
    expect(reply.link?.to).toMatch(/^\/learning\?person=emp-\d+&skill=sql$/)
  })

  it('gives the score the hiring screen gives', () => {
    const top = rankCandidates(JOBS[0], CANDIDATES)[0]
    expect(ask('ผู้สมัครคนไหนน่าสนใจ').rows?.[0].value).toBe(top.match.total.toFixed(1))
  })

  it('says so when it cannot answer, and cites nothing', () => {
    const reply = ask('พรุ่งนี้ฝนตกไหม')
    expect(reply.text).toBe(translate('th', 'ask.unknown'))
    expect(reply.source).toBeUndefined()
  })
})

describe('questions are read the way they were meant', () => {
  it('does not take a name for a shorter one inside it', () => {
    expect(ask('ปิยะพงษ์ทำ SQL ได้ไหม').text).toContain('ปิยะพงษ์ ห.')
    expect(ask('ปิยะทำ SQL ได้ไหม').text).toContain('ปิยะ ส.')
  })

  it.each(['ใครว่าง', 'ใครไม่ยุ่งบ้าง', 'ใครภาระงานน้อยที่สุด', 'who has the least workload'])('%s: people with room', (q) => {
    const least = Math.min(...EMPLOYEES.map((e) => e.workload))
    expect(ask(q).rows?.[0].value).toBe(`${least}%`)
  })

  it.each(['ใครงานล้นมือ', 'ใครไม่ว่าง'])('%s: people without', (q) => {
    const most = Math.max(...EMPLOYEES.map((e) => e.workload))
    expect(ask(q).rows?.[0].value).toBe(`${most}%`)
  })

  it('offers nobody overloaded when asked who is free for a skill', () => {
    const ids = ask('ใครว่างและทำ SQL ได้').rows!.map((r) => r.id)
    expect(EMPLOYEES.filter((e) => ids.includes(e.id)).some(isOverloaded)).toBe(false)
  })

  it('counts a department instead of reading its name as a skill', () => {
    const count = EMPLOYEES.filter((e) => e.department === 'Marketing').length
    expect(ask('ทีมการตลาดมีกี่คน').text).toContain(`${count} คน`)
    expect(ask('ทีมการตลาดมีกี่คน', SALES).rows).toBeUndefined()
  })

  it('has no salary to give, whoever is named', () => {
    expect(ask('เงินเดือนเจนจิราเท่าไหร่').text).toBe(translate('th', 'ask.salary'))
  })

  it('says when no work needs a skill', () => {
    expect(ask('who is best at design', HR, 'en').text).toContain('No job or project needs it now')
  })

  it('answers an employee about themselves', () => {
    expect(ask('ฉันควรพัฒนาอะไร', ONE).text).toContain('ณิชา')
  })
})

describe('every screen names the same person', () => {
  const person = personToGrow('ai-tools', EMPLOYEES)!

  it('for the skill the company lacks', () => {
    expect(ask('ควรส่งใครไปอบรม').link?.to).toBe(`/learning?person=${person.id}&skill=ai-tools`)
    const campaign = PROJECTS.find((p) => p.requiredSkills.some((r) => r.skillId === 'ai-tools'))!
    expect(selectTeam(campaign).members.map((m) => m.employee.id)).toContain(person.id)
  })

  it('and never someone overloaded', () => {
    for (const insight of generateInsights()) {
      const id = insight.kind === 'at-risk-skill' ? /person=(emp-\d+)/.exec(insight.to)?.[1] : undefined
      if (id) expect(isOverloaded(EMPLOYEES.find((e) => e.id === id)!), insight.id).toBe(false)
    }
  })
})

describe('answers stay inside what the role may see', () => {
  it('gives a manager nobody from another department', () => {
    for (const question of ['ใครเก่ง SQL', 'ใครงานล้นมือ', 'ใครว่าง', 'ใครพร้อมเลื่อนตำแหน่ง']) {
      for (const row of ask(question, SALES).rows ?? []) {
        expect(EMPLOYEES.find((e) => e.id === row.id)?.department, question).toBe('Sales')
      }
    }
  })

  it('tells a manager nothing about someone outside the team', () => {
    const reply = ask('ปิยะ ส. ภาระงานเท่าไร', SALES)
    expect(reply.text).toBe(translate('th', 'ask.notAllowed', { name: 'ปิยะ ส.' }))
    expect(reply.rows).toBeUndefined()
  })

  it('shows an employee only themselves', () => {
    for (const question of ['ใครเก่ง Client Handling', 'ใครงานล้นมือ', 'มีพนักงานกี่คน']) {
      const people = (ask(question, ONE).rows ?? []).filter((r) => r.id.startsWith('emp-'))
      expect(people.every((r) => r.id === 'emp-08'), question).toBe(true)
    }
  })

  it('keeps candidates with HR', () => {
    for (const session of [CEO, SALES, ONE]) {
      const reply = ask('ผู้สมัครคนไหนน่าสนใจ', session)
      expect(reply.text).toBe(translate('th', 'ask.hire.denied'))
      expect(reply.rows).toBeUndefined()
    }
  })
})

describe('suggested questions', () => {
  it.each([
    ['HR', HR],
    ['CEO', CEO],
    ['manager', SALES],
    ['employee', ONE],
  ])('always have an answer (%s)', (_, session) => {
    for (const locale of ['th', 'en'] as const) {
      const questions = suggestions(context(session, locale))
      expect(questions.length).toBeGreaterThan(0)
      for (const question of questions) {
        expect(answer(question, context(session, locale)).source, question).toBeTruthy()
      }
    }
  })
})
