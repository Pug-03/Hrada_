import { describe, expect, it } from 'vitest'

import { EMPLOYEES } from '@/data/employees'

import { skillLevelOf } from './scoring'
import { byDepartment, byLevel, levelX } from './skillMap'

const WIDTHS = [300, 560, 900]

describe('the skill map', () => {
  it.each(WIDTHS)('places everyone once and inside the frame at %ipx', (width) => {
    for (const layout of [byDepartment(EMPLOYEES, width), byLevel(EMPLOYEES, 'sql', width)]) {
      expect(layout.spots.size).toBe(EMPLOYEES.length)
      for (const { x, y } of layout.spots.values()) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(width)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(layout.height)
      }
    }
  })

  it.each(WIDTHS)('stands people at their real level, without overlap, at %ipx', (width) => {
    const { spots, dot } = byLevel(EMPLOYEES, 'ai-tools', width)
    const having = EMPLOYEES.filter((e) => skillLevelOf(e, 'ai-tools') > 0)
    for (const e of having) expect(spots.get(e.id)!.x).toBeCloseTo(levelX(skillLevelOf(e, 'ai-tools'), width))
    const placed = having.map((e) => spots.get(e.id)!)
    placed.forEach((a, i) =>
      placed.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(dot)),
    )
  })
})
