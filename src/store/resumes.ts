import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Candidate } from '@/data/types'

import { persistedStorage, restoreWhenValid } from './storage'

/**
 * Candidates added through the resume drop-zone. Kept apart from CANDIDATES,
 * which is seed data, and persisted because HR's decisions about them are.
 */
interface ResumeState {
  candidates: Candidate[]
  add: (candidate: Candidate) => void
  reset: () => void
}

export const useResumes = create<ResumeState>()(
  persist(
    (set) => ({
      candidates: [],
      add: (candidate) => set((state) => ({ candidates: [...state.candidates, candidate] })),
      reset: () => set({ candidates: [] }),
    }),
    {
      name: 'hrada-resumes',
      storage: persistedStorage<ResumeState>(),
      merge: restoreWhenValid<ResumeState>({ candidates: Array.isArray }),
    },
  ),
)
