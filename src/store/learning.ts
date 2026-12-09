import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { SKILLS } from '@/data/skills'
import type { SkillId } from '@/data/types'

import { isRecord, persistedStorage, restoreWhenValid } from './storage'

/**
 * Learning Path progress per person. Two states rather than one, because
 * §10.11 measures started (Employee Engagement in Development Plan) and
 * completed (Skill Completion Rate) as different things.
 */
interface LearningState {
  started: Record<string, string[]>
  completed: Record<string, string[]>
  /** The skill a person's plan is for. Absent means their career plan. */
  focus: Record<string, SkillId>
  /** `focus` is the plan the step was ticked in, so progress is counted against that plan. */
  toggleStarted: (employeeId: string, stepId: string, focus?: SkillId | null) => void
  toggleCompleted: (employeeId: string, stepId: string, focus?: SkillId | null) => void
  reset: () => void
}

const toggle = (list: string[] = [], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id]

function withFocus(all: Record<string, SkillId>, employeeId: string, focus?: SkillId | null) {
  const next = { ...all }
  if (focus) next[employeeId] = focus
  else delete next[employeeId]
  return next
}

/** Each person's entry must be a list; anything else is dropped. */
const onlyLists = (record: Record<string, string[]>) =>
  Object.fromEntries(Object.entries(record).filter(([, ids]) => Array.isArray(ids)))

export const useLearning = create<LearningState>()(
  persist(
    (set) => ({
      started: {},
      completed: {},
      focus: {},
      toggleStarted: (employeeId, stepId, focus) =>
        set((state) => ({
          focus: withFocus(state.focus, employeeId, focus),
          started: { ...state.started, [employeeId]: toggle(state.started[employeeId], stepId) },
        })),
      /** Completing a step implies it was started. */
      toggleCompleted: (employeeId, stepId, focus) =>
        set((state) => {
          const completed = toggle(state.completed[employeeId], stepId)
          const nowComplete = completed.includes(stepId)
          const started = nowComplete
            ? [...new Set([...(state.started[employeeId] ?? []), stepId])]
            : (state.started[employeeId] ?? [])
          return {
            focus: withFocus(state.focus, employeeId, focus),
            completed: { ...state.completed, [employeeId]: completed },
            started: { ...state.started, [employeeId]: started },
          }
        }),
      reset: () => set({ started: {}, completed: {}, focus: {} }),
    }),
    {
      name: 'hrada-learning',
      storage: persistedStorage<LearningState>(),
      merge: (saved, current) => {
        const next = restoreWhenValid<LearningState>({ started: isRecord, completed: isRecord, focus: isRecord })(saved, current)
        return {
          ...next,
          started: onlyLists(next.started),
          completed: onlyLists(next.completed),
          focus: Object.fromEntries(
            Object.entries(next.focus).filter(([, id]) => SKILLS.some((s) => s.id === id)),
          ),
        }
      },
    },
  ),
)
