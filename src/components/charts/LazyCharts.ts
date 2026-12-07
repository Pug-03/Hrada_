/**
 * The charts, loaded on demand. Recharts is the largest dependency in the app
 * and only three screens draw with it, so the entry screen does not pay for it.
 * Screens import from here; Charts.tsx stays the place the charts are defined.
 */
import { lazyChart } from './lazyChart'

export const CoverageBarChart = lazyChart(
  async () => ({ default: (await import('./Charts')).CoverageBarChart }),
  220,
)
export const SkillHistoryLineChart = lazyChart(
  async () => ({ default: (await import('./Charts')).SkillHistoryLineChart }),
  240,
)
export const SkillRadarChart = lazyChart(
  async () => ({ default: (await import('./Charts')).SkillRadarChart }),
  280,
)
