import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { persistedStorage, restoreWhenValid } from './storage'

import { ORG } from '@/data/employees'
import type { Department, UserRole } from '@/data/types'

interface SessionState {
  role: UserRole | null
  /** Which department a Manager leads — scopes everything they can see. */
  managerDepartment: Department | null
  /** Which person an Employee is signed in as. */
  employeeId: string | null
  /** True after "Try it now": example data and the tour. */
  isGuest: boolean
  /** What a registered visitor asked to be called. Stays on this device. */
  nickname: string
  signInAsGuest: () => void
  register: (nickname: string) => void
  signInAsHR: () => void
  signInAsCEO: () => void
  signInAsManager: (department: Department) => void
  signInAsEmployee: (employeeId: string) => void
  signOut: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      role: null,
      managerDepartment: null,
      employeeId: null,
      isGuest: false,
      nickname: '',
      // HR, because it is the one role that can open every screen.
      signInAsGuest: () =>
        set({ role: 'HR', managerDepartment: null, employeeId: null, isGuest: true, nickname: '' }),
      register: (nickname) => set({ isGuest: false, nickname: nickname.trim().slice(0, 30) }),
      signInAsHR: () => set({ role: 'HR', managerDepartment: null, employeeId: null }),
      signInAsCEO: () => set({ role: 'CEO', managerDepartment: null, employeeId: null }),
      signInAsManager: (department) =>
        set({ role: 'Manager', managerDepartment: department, employeeId: null }),
      signInAsEmployee: (employeeId) =>
        set({ role: 'Employee', managerDepartment: null, employeeId }),
      signOut: () =>
        set({ role: null, managerDepartment: null, employeeId: null, isGuest: false, nickname: '' }),
    }),
    {
      name: 'hrada-session',
      storage: persistedStorage<SessionState>(),
      merge: restoreWhenValid<SessionState>({
        role: (v) => v === null || ['HR', 'Manager', 'Employee', 'CEO'].includes(v as string),
        managerDepartment: (v) => v === null || ORG.departments.includes(v as Department),
        employeeId: (v) => v === null || typeof v === 'string',
        isGuest: (v) => typeof v === 'boolean',
        nickname: (v) => typeof v === 'string',
      }),
    },
  ),
)
