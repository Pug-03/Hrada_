import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { persistedStorage, restoreWhenValid } from './storage'

export type Theme = 'light' | 'dark'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'hrada-theme',
      storage: persistedStorage<ThemeState>(),
      merge: restoreWhenValid<ThemeState>({ theme: (v) => v === 'light' || v === 'dark' }),
    },
  ),
)

/** The stylesheet keys off this attribute, so it is kept in step with the store. */
function apply(theme: Theme) {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme
}
apply(useTheme.getState().theme)
useTheme.subscribe((state) => apply(state.theme))

/** Changes every colour in one step instead of letting each one fade on its own. */
export function switchTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.add('theme-switching')
  useTheme.getState().setTheme(theme)
  // Reading a style makes the browser apply the new colours before transitions return.
  void getComputedStyle(root).backgroundColor
  requestAnimationFrame(() => root.classList.remove('theme-switching'))
}
