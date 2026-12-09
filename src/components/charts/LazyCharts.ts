/**
 * The charts, loaded on demand. Recharts is the largest dependency in the app
 * and only three screens draw with it, so the entry screen does not pay for it.
 * Screens import from here; Charts.tsx stays the place the charts are defined.
 */
import { lazyChart } from './lazyChart'

/** Fetches them while nothing else is happening, so opening a profile does not wait. */
export const preloadCharts = () => void import('./Charts')

export const SkillHistoryLineChart = lazyChart(
  async () => ({ default: (await import('./Charts')).SkillHistoryLineChart }),
  280,
)
export const SkillRadarChart = lazyChart(
  async () => ({ default: (await import('./Charts')).SkillRadarChart }),
  280,
)
