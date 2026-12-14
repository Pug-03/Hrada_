import { useEffect, useRef, type ReactNode } from 'react'

/** 0 to 1 with soft ends. */
const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Points along a rounded rectangle (a superellipse), evenly spaced by distance, clockwise from the top. */
function track(a: number, b: number, count: number) {
  const n = 5
  const dense: [number, number][] = []
  for (let i = 0; i <= 720; i++) {
    const t = -Math.PI / 2 + (i / 720) * 2 * Math.PI
    const cos = Math.cos(t)
    const sin = Math.sin(t)
    dense.push([a * Math.sign(cos) * Math.abs(cos) ** (2 / n), b * Math.sign(sin) * Math.abs(sin) ** (2 / n)])
  }
  const along = [0]
  for (let i = 1; i < dense.length; i++)
    along.push(along[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
  const total = along[along.length - 1]
  const points: [number, number][] = []
  let j = 0
  for (let k = 0; k <= count; k++) {
    const want = (k / count) * total
    while (j < along.length - 2 && along[j + 1] < want) j++
    const f = (want - along[j]) / (along[j + 1] - along[j] || 1)
    points.push([
      dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f,
      dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f,
    ])
  }
  return points
}

/**
 * Cards that travel slowly round the edge of their container, evenly spaced,
 * clear of whatever sits in the middle. Hovering a card stops them all, so it
 * can be read. With reduced motion they stand still at their places.
 *
 * Each card moves by a transform animation, so the browser's compositor runs it.
 */
export function Orbit({
  children,
  lap = 90_000,
  fade = 0,
}: {
  children: ReactNode[]
  lap?: number
  /** How far cards dim down the sides, 0 to 1, for a screen too narrow to keep them clear of the text. */
  fade?: number
}) {
  const ring = useRef<HTMLDivElement>(null)
  const moving = useRef<Animation[]>([])
  // Reasons to stand still: reduced motion, a pointer on a card, or nobody looking.
  const still = useRef({ calm: false, held: false, away: false })
  const sync = () => {
    const { calm, held, away } = still.current
    moving.current.forEach((a) => (calm || held || away ? a.pause() : a.play()))
  }

  useEffect(() => {
    const el = ring.current
    if (!el || typeof el.animate !== 'function') return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

    const lay = () => {
      still.current.calm = reduce.matches
      const { width, height } = el.getBoundingClientRect()
      const movers = Array.from(el.children) as HTMLElement[]
      const card = movers[0]?.firstElementChild as HTMLElement | null
      // Hidden on a narrower screen: keep the cards where they were for when it widens.
      if (!width || !card) return

      const was = moving.current[0]?.currentTime
      // They start an eighth of a lap round, at the corners, which is also where they
      // stand with reduced motion: clear of the text in the middle and of anything under it.
      const elapsed = typeof was === 'number' ? was : lap / 8
      moving.current.forEach((a) => a.cancel())
      // Out past the container's sides a little when the window has room for it.
      const room = Math.max(0, Math.min(56, (window.innerWidth - width) / 2 - 24))
      const b = height / 2 - card.offsetHeight * 0.45
      const path = track(width / 2 - card.offsetWidth / 2 + room, b, 120)
      // Smaller across the top and bottom, as if further away, which also keeps them clear of the text.
      const frames = path.map(([x, y]) => {
        const up = Math.abs(y / b)
        return {
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 - 0.12 * up ** 3).toFixed(3)})`,
          // Down the sides they pass behind the text, so they dim there.
          opacity: (1 - fade * (1 - ease((up - 0.72) / 0.22))).toFixed(3),
        }
      })

      moving.current = movers.map((mover, i) => {
        const a = mover.animate(frames, { duration: lap, iterations: Infinity })
        a.currentTime = elapsed + (i / movers.length) * lap
        return a
      })
      sync()
    }

    // Scrolled away or in a background tab, nothing needs to move. Both are
    // remembered, so coming back to the tab doesn't restart cards scrolled out of view.
    let inView = true
    const look = () => {
      still.current.away = !inView || document.hidden
      sync()
    }
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      look()
    })

    const watch = new ResizeObserver(lay)
    watch.observe(el)
    seen.observe(el)
    // The path reaches past the container when the window is wider, which alone doesn't resize it.
    window.addEventListener('resize', lay)
    document.addEventListener('visibilitychange', look)
    reduce.addEventListener('change', lay)
    return () => {
      watch.disconnect()
      seen.disconnect()
      window.removeEventListener('resize', lay)
      document.removeEventListener('visibilitychange', look)
      reduce.removeEventListener('change', lay)
      moving.current.forEach((a) => a.cancel())
      moving.current = []
    }
  }, [lap, fade])

  const hold = (held: boolean) => {
    still.current.held = held
    sync()
  }

  return (
    <div ref={ring} aria-hidden className="pointer-events-none absolute inset-0">
      {children.map((child, i) => (
        <div
          key={i}
          className="pointer-events-auto absolute top-1/2 left-1/2 size-0"
          onPointerEnter={() => hold(true)}
          onPointerLeave={() => hold(false)}
        >
          {child}
        </div>
      ))}
    </div>
  )
}
