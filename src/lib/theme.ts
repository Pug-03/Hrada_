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
    ink: '#F1F5F2',
    panel: '#FFFFFF',
    'panel-raised': '#E5EDE8',
    line: '#D3DED8',
    signal: '#0B5D43',
    'on-signal': '#FFFFFF',
    sky: '#0A6447',
    haze: '#4A5D55',
    text: '#10231C',
    warn: '#9A4D00',
    critical: '#B3261E',
    brand: '#0B5D43',
    'on-brand': '#FFFFFF',
    'brand-muted': '#DCEBE4',
    lime: '#D7F25A',
    'on-lime': '#10231C',
    'dept-1': '#C2410C',
    'dept-2': '#1D4ED8',
    'dept-3': '#7C3AED',
    'dept-4': '#0F766E',
    'dept-5': '#BE185D',
  },
  dark: {
    ink: '#0C1411',
    panel: '#14201B',
    'panel-raised': '#1B2A23',
    line: '#2A3A32',
    signal: '#D7F25A',
    'on-signal': '#10231C',
    sky: '#7FDDB4',
    haze: '#9DB3A9',
    text: '#E8F1EC',
    warn: '#F2B053',
    critical: '#FF8F86',
    brand: '#1C4A3C',
    'on-brand': '#FFFFFF',
    'brand-muted': '#CFE3D9',
    lime: '#D7F25A',
    'on-lime': '#10231C',
    'dept-1': '#FB923C',
    'dept-2': '#7AA2FF',
    'dept-3': '#C4A1FF',
    'dept-4': '#4FD1C5',
    'dept-5': '#F472B6',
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
  display: 52,
  title: 36,
  section: 22,
  body: 17,
  small: 16,
  micro: 15,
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

/** Order the constellation clusters render in, so the legend and the layout agree. */
export const DEPARTMENT_ORDER = ['Marketing', 'Data', 'Product', 'Operations', 'Sales']

/** Five departments, five hues that also differ in lightness, so they can be told apart. */
export function departmentColor(department: string, alpha = 1): string {
  const index = DEPARTMENT_ORDER.indexOf(department)
  const base = index === -1 ? colors.haze : `var(--color-dept-${index + 1})`
  return alpha >= 1 ? base : withAlpha(base, alpha)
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

/** Multi-series charts: brand green first, then two department hues that differ in lightness. */
export const seriesPalette = [colors.signal, 'var(--color-dept-1)', 'var(--color-dept-2)'] as const
