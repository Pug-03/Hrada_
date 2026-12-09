/** Regressions for the problems the pre-redesign audit confirmed (docs/audit/before). */
import { describe, expect, it } from 'vitest'

import { EMPLOYEES, getEmployee } from '@/data/employees'
import { PROJECTS } from '@/data/projects'
import { translate, type TFunction } from '@/lib/i18n'
import { renderInsight } from '@/lib/i18n/insights'

import {
  calcLearningOutcome,
  calcPromotionReadiness,
  calcWorkforceHealth,
  generateInsights,
  radarAxes,
  seniorityOf,
  selectTeam,
  targetRoleOf,
} from './scoring'

const th: TFunction = (key, params) => translate('th', key, params)

describe('B5 learning outcome rounding', () => {
  it('reports a small move as itself, not as zero', () => {
    expect(calcLearningOutcome(3.2, 3.25).delta).toBe(0.05)
  })
  it('flags +0.25 as under the 0.3 threshold', () => {
    expect(calcLearningOutcome(2.0, 2.25).lowOutcomeFlag).toBe(true)
  })
})

describe('B6 promotion readiness total', () => {
  it('equals the sum of the parts shown beside it, for everyone', () => {
    for (const employee of EMPLOYEES) {
      const { score, components } = calcPromotionReadiness(employee)
      const sum = components.reduce((total, c) => total + c.earned, 0)
      expect(score * 100, employee.id).toBeCloseTo(sum, 6)
    }
  })
})

describe('B7 a team of four or more carries someone growing, or says why not', () => {
  it.each(PROJECTS.flatMap((p) => [4, 5, 6].map((size) => [p.id, size] as const)))('%s at %i', (id, size) => {
    const team = selectTeam(PROJECTS.find((p) => p.id === id)!, EMPLOYEES, size)
    const growing = team.members.some((m) => m.talent.qualified && m.talent.type === 'Developing Talent')
    const explained = team.steps.some((s) => s.id === 'team.step.noDeveloping')
    expect(growing || explained).toBe(true)
  })
})

describe('B8 the radar shows what the target role asks for', () => {
  it('includes every required skill, including one the person is weak in', () => {
    const jenjira = getEmployee('emp-01')
    const axes = radarAxes(jenjira, targetRoleOf(jenjira))
    expect(axes.map((a) => a.skillId)).toContain('leadership')
    expect(axes.every((a) => a.required !== undefined)).toBe(true)
  })
})

describe('B9 and B16 the critical gap explains each source', () => {
  const critical = generateInsights().find((i) => i.kind === 'critical-skill-gap')!

  it('states the level each source asks for', () => {
    const text = renderInsight(critical, th, 'th').computedFrom
    expect(text).toContain('Senior Data Analyst ต้องการระดับ 3.5')
  })
  it('joins the sources in the active language', () => {
    expect(renderInsight(critical, th, 'th').computedFrom).not.toContain(' and ')
  })
})

describe('B10 urgent risks come before watch ones', () => {
  it('orders every urgent at-risk skill ahead of every other warning', () => {
    const warns = generateInsights().filter((i) => i.severity === 'warn')
    const urgent = warns.filter((i) => i.payload.kind === 'at-risk-skill' && i.payload.urgent)
    expect(warns.slice(0, urgent.length)).toEqual(urgent)
  })
})

describe('B18 internal mobility is never a step down', () => {
  it('only offers roles at the same seniority or above', () => {
    for (const move of calcWorkforceHealth().internalMobility) {
      expect(seniorityOf(move.role.title), move.employee.title).toBeGreaterThanOrEqual(
        seniorityOf(move.employee.title),
      )
    }
  })
})

describe('B3 a team view does not speak for the organisation', () => {
  it('says "your team" when only one department was counted', () => {
    const team = EMPLOYEES.filter((e) => e.department === 'Data')
    const critical = generateInsights(team).find((i) => i.kind === 'critical-skill-gap')!
    const rendered = renderInsight(critical, th, 'th')
    expect(rendered.title).toContain('ในทีม')
    expect(rendered.computedFrom).not.toContain('องค์กร')
  })
})
