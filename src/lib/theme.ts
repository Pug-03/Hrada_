/**
 * Design tokens, mirrored from the @theme block in src/index.css so TypeScript
 * (charts, SVG) can reach the same values Tailwind uses. The palette is closed.
 */
export const palettes = {
  light: {
    ink: '#F4F7FB',
    panel: '#FFFFFF',
    'panel-raised': '#E9EFF7',
    line: '#D3DCE9',
    'line-strong': '#74839B',
    signal: '#1D4FA8',
    'on-signal': '#FFFFFF',
    sky: '#1D56C0',
    haze: '#4A5A73',
    text: '#0F1B33',
    warn: '#8A5200',
    critical: '#9B1035',
    brand: '#14294F',
    'on-brand': '#FFFFFF',
    'brand-muted': '#C6D5EF',
    'brand-raised': '#213A68',
    dot: '#3D64A8',
    amber: '#FFC766',
    accent: '#BFD7FF',
    'on-accent': '#0F1B33',
    'dept-1': '#1D56C0',
    'dept-2': '#14294F',
    'dept-3': '#5B4BC4',
    'dept-4': '#0B6B7D',
    'dept-5': '#5A6A84',
  },
  dark: {
    ink: '#0B1220',
    panel: '#121C2E',
    'panel-raised': '#1B2840',
    line: '#2C3B56',
    'line-strong': '#7587A8',
    signal: '#9CC2FF',
    'on-signal': '#0B1220',
    sky: '#9CC2FF',
    haze: '#A6B4CC',
    text: '#E8EEF8',
    warn: '#FFC766',
    critical: '#FF8A80',
    brand: '#16284C',
    'on-brand': '#FFFFFF',
    'brand-muted': '#C6D5EF',
    'brand-raised': '#24406F',
    dot: '#3D64A8',
    amber: '#FFC766',
    accent: '#BFD7FF',
    'on-accent': '#0B1220',
    'dept-1': '#7FB0FF',
    'dept-2': '#C6D5EF',
    'dept-3': '#B3A6FF',
    'dept-4': '#5FC9DC',
    'dept-5': '#9FB0CB',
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
  display: 56,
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

/** Multi-series charts: brand blue first, then two hues that differ in lightness. */
export const seriesPalette = [colors.sky, 'var(--color-dept-4)', 'var(--color-dept-3)'] as const
