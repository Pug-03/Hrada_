import { create } from 'zustand'

import type { Candidate } from '@/data/types'

import { useSession } from './session'

export interface Turn {
  id: number
  question: string
  /** Who had been added when it was asked, so an earlier answer does not change. */
  addedCandidates: Candidate[]
}

interface ChatState {
  /** null until the visitor decides: open beside a wide screen, closed on a small one. */
  open: boolean | null
  turns: Turn[]
  setOpen: (open: boolean) => void
  add: (question: string, addedCandidates: Candidate[]) => void
  reset: () => void
}

let nextId = 1

/**
 * Not persisted: a chat belongs to one visitor and one role. Only the question
 * is kept; the answer is worked out when drawn, so it follows the language.
 */
export const useChat = create<ChatState>((set) => ({
  open: null,
  turns: [],
  setOpen: (open) => set({ open }),
  add: (question, addedCandidates) =>
    set((s) => ({ turns: [...s.turns, { id: nextId++, question, addedCandidates }] })),
  reset: () => set({ turns: [], open: null }),
}))

// What one role was told must not stay on screen for the next.
useSession.subscribe((now, before) => {
  if (
    now.role !== before.role ||
    now.employeeId !== before.employeeId ||
    now.managerDepartment !== before.managerDepartment
  ) {
    useChat.setState({ turns: [] })
  }
})
