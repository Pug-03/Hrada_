import { create } from 'zustand'

import { useSession } from './session'

/** The tour's position. Not persisted: a reload should not resume half way. */
export const GUIDE_STEPS = ['/dashboard', '/employees/emp-01', '/recruit', '/team-matching', '/learning'] as const

interface GuideState {
  step: number | null
  start: () => void
  next: () => void
  close: () => void
}

export const useGuide = create<GuideState>((set) => ({
  step: null,
  start: () => set({ step: 0 }),
  next: () =>
    set(({ step }) => ({ step: step === null || step >= GUIDE_STEPS.length - 1 ? null : step + 1 })),
  close: () => set({ step: null }),
}))

// A different role may not be allowed on the next step's screen.
useSession.subscribe((state, previous) => {
  if (state.role !== previous.role) useGuide.getState().close()
})
