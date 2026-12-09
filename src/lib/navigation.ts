import { createContext } from 'react'
import type { NavigationType } from 'react-router-dom'

/**
 * How the current address was reached: POP for back and forward. The router's
 * own hook always says POP under `<Routes location>`, so App passes it down.
 */
export const NavigationKind = createContext<`${NavigationType}`>('POP')
