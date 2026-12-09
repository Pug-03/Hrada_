import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { SKILLS } from '@/data/skills'
import type { Candidate } from '@/data/types'

import { isRecord, persistedStorage, restoreWhenValid } from './storage'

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
    typeof c.name === 'string' &&
    typeof c.nameLatin === 'string' &&
    typeof c.yearsExperience === 'number' &&
    typeof c.assessmentScore === 'number' &&
    isRecord(c.education) &&
    Array.isArray(c.skills) &&
    c.skills.every((s) => SKILLS.some((known) => known.id === s?.skillId) && typeof s.level === 'number') &&
    Array.isArray(c.projects) &&
    c.projects.every(isRecord) &&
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
