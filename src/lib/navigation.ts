import { createContext } from 'react'
import type { NavigationType } from 'react-router-dom'

/**
 * How the current address was reached: POP for back and forward. The router's
 * own hook always says POP under `<Routes location>`, so App passes it down.
 */
export const NavigationKind = createContext<`${NavigationType}`>('POP')

/**
 * Set while the browser carries a pressed avatar to its person's page. That
 * page arrives inside the browser's own transition, so it must not also run
 * its entrance afterwards: that replay is a visible flash.
 */
let carrying = false

export function markCarried(on: boolean) {
  carrying = on
}

export function arrivedByCarry(): boolean {
  return carrying
}
