import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { colors, DEPARTMENT_ORDER, departmentColor, departmentHalo, departmentSwatch, palettes, withAlpha } from './theme'

/** Two themes, one set of token names. The hex values are checked here; everything else uses the variables. */
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe.each(['light', 'dark'] as const)('%s theme', (theme) => {
  const palette = palettes[theme]
  const block = theme === 'light' ? css.match(/@theme static \{[^}]*\}/)![0] : css.match(/:root\[data-theme='dark'\] \{[^}]*\}/)![0]

  it('matches the stylesheet', () => {
    for (const [token, hex] of Object.entries(palette)) {
      expect(block, token).toContain(`--color-${token}: ${hex};`)
    }
  })

  it.each(['text', 'haze', 'sky', 'warn', 'critical'] as const)('%s text reads on every surface (AA)', (fg) => {
    for (const surface of ['ink', 'panel', 'panel-raised'] as const) {
      expect(contrast(palette[fg], palette[surface]), `${fg} on ${surface}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('button text reads on the button colour', () => {
    expect(contrast(palette['on-signal'], palette.signal)).toBeGreaterThanOrEqual(4.5)
  })

  it('reads on the brand field and the accent button', () => {
    expect(contrast(palette['on-brand'], palette.brand)).toBeGreaterThanOrEqual(7)
    expect(contrast(palette['brand-muted'], palette.brand)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(palette.accent, palette.brand)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(palette['on-accent'], palette.accent)).toBeGreaterThanOrEqual(7)
  })
})

describe('colours handed to SVG and charts follow the theme', () => {
  it('are variables, never fixed values', () => {
    for (const value of Object.values(colors)) expect(value).toMatch(/^var\(--color-/)
  })
  it('soften with color-mix', () => {
    expect(withAlpha(colors.sky, 0.3)).toBe('color-mix(in srgb, var(--color-sky) 30%, transparent)')
  })
})

describe('department colours', () => {
  it('gives every department a distinct colour', () => {
    expect(new Set(DEPARTMENT_ORDER.map((d) => departmentColor(d))).size).toBe(DEPARTMENT_ORDER.length)
  })
  it('uses each department its own theme colour', () => {
    DEPARTMENT_ORDER.forEach((d, i) => expect(departmentColor(d)).toBe(`var(--color-dept-${i + 1})`))
  })
  it.each(['light', 'dark'] as const)('keeps department colours readable on a %s panel', (theme) => {
    for (const i of [1, 2, 3, 4, 5]) {
      const hex = palettes[theme][`dept-${i}` as 'dept-1']
      expect(contrast(hex, palettes[theme].panel)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('keeps the halo softer than the swatch', () => {
    expect(departmentHalo('Data')).toContain('24%, transparent')
    expect(departmentSwatch('Data')).toContain('95%, transparent')
  })
})
