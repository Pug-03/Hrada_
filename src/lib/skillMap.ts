import type { Employee, SkillId } from '@/data/types'

import { skillLevelOf } from './scoring'
import { DEPARTMENT_ORDER } from './theme'

/**
 * Where each person stands on the skill map, in pixels, for a given width.
 * Two arrangements of the same people: by department, and by level of one
 * skill. Pure, so the component only has to move dots between the two.
 */
export interface Spot {
  x: number
  y: number
  /** 1 is full size. People without the skill step back to a smaller one. */
  scale: number
}

export interface MapLayout {
  height: number
  dot: number
  spots: Map<string, Spot>
  labels: { text: string; x: number; y: number }[]
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export const dotSize = (width: number) => (width < 480 ? 28 : 36)

/** One sunflower-head cluster per department. */
export function byDepartment(people: Employee[], width: number): MapLayout {
  const dot = dotSize(width)
  const step = dot * 0.68
  const departments = DEPARTMENT_ORDER.filter((d) => people.some((e) => e.department === d))
  const columns = Math.min(departments.length, width < 560 ? 2 : 3)
  const radiusOf = (d: string) =>
    step * Math.sqrt(people.filter((e) => e.department === d).length) + dot / 2
  const spots = new Map<string, Spot>()
  const labels: MapLayout['labels'] = []

  let top = 8
  for (let i = 0; i < departments.length; i += columns) {
    const row = departments.slice(i, i + columns)
    const radius = Math.max(...row.map(radiusOf))
    const cell = width / row.length
    row.forEach((department, column) => {
      const cx = cell * (column + 0.5)
      const cy = top + radius
      people
        .filter((e) => e.department === department)
        .forEach((e, n) => {
          const r = step * Math.sqrt(n + 0.35)
          spots.set(e.id, {
            x: cx + r * Math.cos(n * GOLDEN_ANGLE),
            y: cy + r * Math.sin(n * GOLDEN_ANGLE),
            scale: 1,
          })
        })
      labels.push({ text: department, x: cx, y: top + radius * 2 + 16 })
    })
    top += radius * 2 + 44
  }
  return { height: top, dot, spots, labels }
}

/** The left edge is level 0 and the right edge level 5, with room for half a dot at each end. */
export function levelX(level: number, width: number): number {
  const pad = dotSize(width) / 2 + 4
  return pad + (level / 5) * (width - pad * 2)
}

/**
 * Everyone on one line by level, stacked where they would overlap. Those
 * without the skill wait in rows underneath rather than piling up at zero.
 */
export function byLevel(people: Employee[], skillId: SkillId, width: number): MapLayout & { baseline: number } {
  const dot = dotSize(width)
  const gap = dot + 3
  const spots = new Map<string, Spot>()
  const having = people
    .filter((e) => skillLevelOf(e, skillId) > 0)
    .sort((a, b) => skillLevelOf(b, skillId) - skillLevelOf(a, skillId))

  // Upwards from the axis, each at the lowest free height.
  const placed: { x: number; y: number }[] = []
  for (const person of having) {
    const x = levelX(skillLevelOf(person, skillId), width)
    const near = placed.filter((p) => Math.abs(p.x - x) < gap)
    const heights = [0, ...near.map((p) => p.y + Math.sqrt(gap * gap - (p.x - x) ** 2))].sort((a, b) => a - b)
    const y = heights.find((h) => near.every((p) => Math.hypot(p.x - x, p.y - h) >= gap - 0.01)) ?? 0
    placed.push({ x, y })
    spots.set(person.id, { x, y, scale: 1 })
  }
  const tallest = Math.max(dot * 4, ...placed.map((p) => p.y))
  const baseline = 44 + tallest + dot
  for (const spot of spots.values()) spot.y = baseline - dot / 2 - 8 - spot.y

  const without = people.filter((e) => !spots.has(e.id))
  const small = 0.6
  const pitch = Math.max(24, dot * small + 5)
  const perRow = Math.max(1, Math.floor((width - dot) / pitch))
  const top = baseline + 76
  without.forEach((e, i) =>
    spots.set(e.id, {
      x: dot / 2 + (i % perRow) * pitch,
      y: top + Math.floor(i / perRow) * pitch,
      scale: small,
    }),
  )
  const rows = Math.ceil(without.length / perRow)
  return { height: without.length ? top + rows * pitch - pitch / 2 + 4 : baseline + 36, baseline, dot, spots, labels: [] }
}
