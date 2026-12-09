import { useSearchParams } from 'react-router-dom'

import { useMediaQuery } from './useMediaQuery'

const FIRST = 10

/**
 * On a phone a long list starts with ten. Asking for the rest is kept in the
 * address, so coming back from a person finds the list as it was left.
 */
export function useShortList<T>(items: T[], whole = false) {
  const phone = useMediaQuery('(max-width: 767px)')
  const [params, setParams] = useSearchParams()
  const short = phone && !whole && params.get('all') !== '1' && items.length > FIRST
  return {
    shown: short ? items.slice(0, FIRST) : items,
    short,
    showAll: () => {
      const next = new URLSearchParams(params)
      next.set('all', '1')
      setParams(next, { replace: true })
    },
  }
}
