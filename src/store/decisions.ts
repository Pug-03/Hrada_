import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { isRecord, persistedStorage, restoreWhenValid } from './storage'

/**
 * HR's decisions on candidates. Nothing here is ever set by the system —
 * §12 forbids the product deciding anything about a person, so every value in
 * this store arrives from a human pressing a button.
 */
const DECISIONS = ['interview', 'pass', 'reject'] as const
export type CandidateDecision = (typeof DECISIONS)[number]

interface DecisionState {
  decisions: Record<string, CandidateDecision>
  decide: (candidateId: string, decision: CandidateDecision) => void
  undo: (candidateId: string) => void
  reset: () => void
}

export const useDecisions = create<DecisionState>()(
  persist(
    (set) => ({
      decisions: {},
      decide: (candidateId, decision) =>
        set((state) => ({ decisions: { ...state.decisions, [candidateId]: decision } })),
      undo: (candidateId) =>
        set((state) => {
          const next = { ...state.decisions }
          delete next[candidateId]
          return { decisions: next }
        }),
      reset: () => set({ decisions: {} }),
    }),
    {
      name: 'hrada-decisions',
      storage: persistedStorage<DecisionState>(),
      merge: restoreWhenValid<DecisionState>({
        decisions: (v) => isRecord(v) && Object.values(v as object).every((d) => DECISIONS.includes(d)),
      }),
    },
  ),
)
