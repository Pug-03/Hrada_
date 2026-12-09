import { EMPLOYEES } from '@/data/employees'
import { generateLearningPath } from '@/lib/scoring'

import { useChat } from './chat'
import { useDecisions } from './decisions'
import { useGuide } from './guide'
import { useLearning } from './learning'
import { useResumes } from './resumes'
import { useSession } from './session'

/** Everything a visitor did. Theme and language belong to the booth, so they stay. */
export function resetDemo() {
  useGuide.getState().close()
  useChat.getState().reset()
  useSession.getState().signOut()
  useDecisions.getState().reset()
  useLearning.getState().reset()
  useResumes.getState().reset()
}

/**
 * Made-up progress for the guest, so the progress screens are not all zeroes.
 * The screens that show it say it is example data.
 */
function seedExampleProgress() {
  const started: Record<string, string[]> = {}
  const completed: Record<string, string[]> = {}
  EMPLOYEES.slice(0, 14).forEach((employee, i) => {
    const ids = generateLearningPath(employee).steps.map((step) => step.id)
    completed[employee.id] = ids.slice(0, i % 3)
    started[employee.id] = ids.slice(0, (i % 3) + 1)
  })
  useLearning.setState({ started, completed, focus: {} })
}

export function enterAsGuest() {
  resetDemo()
  seedExampleProgress()
  useSession.getState().signInAsGuest()
  useGuide.getState().start()
}
