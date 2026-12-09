import { useEffect, useRef, useState } from 'react'

/** The short pause while a sample résumé is "read". Leaving the screen cancels it. */
export function useAnalysis(durationMs = 750) {
  const [running, setRunning] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const run = (then: () => void) => {
    setRunning(true)
    timer.current = window.setTimeout(() => {
      setRunning(false)
      then()
    }, durationMs)
  }
  return { running, run }
}
