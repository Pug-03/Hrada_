/**
 * Design tokens, mirrored from the @theme block in src/index.css so TypeScript
 * (charts, SVG, canvas) can reach the same values Tailwind uses.
 *
 * The palette is closed — §3.1 lists these ten colours and nothing else ships.
 * `sky` carries meaning rather than style: it marks a number a scoring function
 * produced. Using it to make something look nice breaks the association the
 * whole interface depends on, so growth and positive movement use it too
 * (never green), and decoration uses none of it.
 */
export const palettes = {
  light: {
    ink: '#F7F9FC',
    panel: '#FFFFFF',
    'panel-raised': '#EEF2F8',
    line: '#D5DEEA',
    signal: '#1D4ED8',
    'on-signal': '#FFFFFF',
    sky: '#0369A1',
    haze: '#465B78',
    text: '#0F1826',
    warn: '#92400E',
    critical: '#B91C1C',
  },
  dark: {
    ink: '#070B12',
    panel: '#0F1826',
    'panel-raised': '#141F30',
    line: '#1C2C42',
    signal: '#2563EB',
    'on-signal': '#FFFFFF',
    sky: '#38BDF8',
    haze: '#8AA2C0',
    text: '#E6EEF9',
    warn: '#F59E0B',
    critical: '#F87171',
  },
} as const

/** What SVG and charts paint with: the variables, so a theme switch repaints them. */
export const colors = {
  ink: 'var(--color-ink)',
  panel: 'var(--color-panel)',
  panelRaised: 'var(--color-panel-raised)',
  line: 'var(--color-line)',
  signal: 'var(--color-signal)',
  sky: 'var(--color-sky)',
  haze: 'var(--color-haze)',
  text: 'var(--color-text)',
  warn: 'var(--color-warn)',
  critical: 'var(--color-critical)',
} as const

/** §3.2 — the only type sizes in the system. */
export const typeScale = {
  display: 40,
  title: 28,
  section: 20,
  body: 16,
  small: 14,
  micro: 13,
} as const

/**
 * §5 — motion is either a response to something the user did, or the single
 * orchestrated Dashboard entrance. These are the only durations in play, so a
 * panel and a toast never disagree about what "fast" means.
 */
export const motion = {
  route: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const },
  hover: { duration: 0.15 },
  panel: { type: 'spring' as const, stiffness: 260, damping: 30 },
  reorder: { type: 'spring' as const, stiffness: 320, damping: 34 },
  counter: 0.9,
  /** Per-department stagger for the constellation's first paint. */
  constellationStagger: 0.12,
} as const

/**
 * A palette colour at a given alpha. The only sanctioned way to soften a
 * token: the hue is never redefined, only its opacity.
 */
export function withAlpha(color: string, alpha: number): string {
  return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`
}

/**
 * Order the constellation clusters render in — Marketing sits at the `sky`
 * end of the blend, Sales at the `signal` end, the other three spaced evenly
 * between. Kept in one place so the legend and the layout agree on it.
 */
export const DEPARTMENT_ORDER = ['Marketing', 'Data', 'Product', 'Operations', 'Sales']

/** Five department identities and no new hue: each is a mix of the two blues. */
export function departmentColor(department: string, alpha = 1): string {
  const index = DEPARTMENT_ORDER.indexOf(department)
  const t = index === -1 ? 0.5 : index / (DEPARTMENT_ORDER.length - 1)
  const mix = `color-mix(in srgb, ${colors.sky} ${Math.round((1 - t) * 100)}%, ${colors.signal})`
  return alpha >= 1 ? mix : withAlpha(mix, alpha)
}

/** The ambient ring behind a node — present but soft at rest. */
export function departmentHalo(department: string): string {
  return departmentColor(department, 0.24)
}

/** Legend key and anything else that needs the identity to actually read. */
export function departmentSwatch(department: string): string {
  return departmentColor(department, 0.95)
}

/**
 * Talent badges, drawn from the palette rather than a new set of hues:
 * sky for evidenced depth, signal for reach across the org, haze for someone
 * still on the way up.
 */
export const talentColor = {
  'Core Expert': colors.sky,
  'Bridge Member': colors.text,
  'Developing Talent': colors.haze,
} as const

/** Multi-series charts cycle the palette, never a new colour. */
export const seriesPalette = [colors.sky, colors.signal, colors.haze] as const
