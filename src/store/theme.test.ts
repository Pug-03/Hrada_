/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'

import { useTheme } from './theme'

describe('theme store', () => {
  it('starts light and writes the choice onto the document', () => {
    expect(useTheme.getState().theme).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    useTheme.getState().setTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
  it('ignores a stored theme that does not exist', () => {
    const merge = useTheme.persist.getOptions().merge!
    expect((merge({ theme: 'neon' }, useTheme.getState()) as { theme: string }).theme).toBe(useTheme.getState().theme)
  })
})
