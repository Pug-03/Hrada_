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

/** The fields scoring reads. A stored entry without them would break the screen. */
const isCandidate = (value: unknown): value is Candidate => {
  const c = value as Partial<Candidate> | null
  return (
    typeof c?.id === 'string' &&
    typeof c.appliedJobId === 'string' &&
    Array.isArray(c.skills) &&
    Array.isArray(c.projects) &&
    Array.isArray(c.certifications)
  )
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
      merge: (saved, current) => {
        const next = restoreWhenValid<ResumeState>({ candidates: Array.isArray })(saved, current)
        return { ...next, candidates: next.candidates.filter(isCandidate) }
      },
    },
  ),
)
