/**
 * The pressed button folds itself into a paper plane, the way one is folded by
 * hand, in one continuous movement:
 *
 *   1. the label lifts off and the pill's round ends square up into a sheet,
 *   2. the two right-hand corners fold in to make a point,
 *   3. the sheet folds in half along its middle,
 *   4. the wings open out and the plane takes shape,
 *
 * then it pulls back once and flies off the top right while the page fades and
 * the next screen eases in.
 *
 * The sheet is one SVG whose facets (two halves, two corner flaps, a keel and a
 * crease) move vertex by vertex between those five shapes. A facet that turns
 * past edge-on is seen from its back, so its shade darkens as it goes over.
 *
 * Reduced motion, or a browser without the Web Animations API, goes straight on.
 */
let flying = false

type Point = readonly [number, number]
type Facet = {
  /** The facet's corners in each of the five shapes. */
  at: readonly (readonly Point[])[]
  /** Lighter (+) or darker (−) than the paper, in percent, for each shape. */
  shade: readonly number[]
  /** How opaque the facet is in each shape. */
  show: readonly number[]
  /** How strongly its edges are drawn in each shape; a flat sheet shows only its outline. */
  edge?: readonly number[]
  line?: boolean
  closed?: boolean
}

/** When each shape is reached, in ms from the press. */
const AT = [0, 170, 460, 760, 1120]
const FLIGHT_AT = 1150
const FLIGHT_FOR = 1100
const FADE_AT = 1420
const GO_AT = 1860

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** Ease out with a little overshoot, so the wings snap open. */
const outBack = (t: number) => {
  const c = 1.3
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}
const EASE = [inOut, inOut, inOut, outBack]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * How light a CSS colour is, 0 to 1. Any colour syntax, by painting it on a
 * one-pixel canvas; a see-through one counts as light.
 */
function lightness(color: string) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!ctx) return 1
  ctx.canvas.width = ctx.canvas.height = 1
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data
  if (alpha < 128) return 1
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

/** A rectangle of half-size a × b with corners of radius r, as polygon points. */
function pill(a: number, b: number, r: number) {
  const corners: [number, number, number][] = [
    [a - r, -b + r, -Math.PI / 2],
    [a - r, b - r, 0],
    [-a + r, b - r, Math.PI / 2],
    [-a + r, -b + r, Math.PI],
  ]
  return corners
    .flatMap(([x, y, from]) =>
      Array.from({ length: 9 }, (_, k) => {
        const t = from + (k / 8) * (Math.PI / 2)
        return `${(x + r * Math.cos(t)).toFixed(2)},${(y + r * Math.sin(t)).toFixed(2)}`
      }),
    )
    .join(' ')
}

export function launchFrom(button: HTMLElement, page: HTMLElement | null, go: () => void) {
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (calm || typeof button.animate !== 'function') {
    go()
    return
  }
  if (flying) return
  flying = true

  const box = button.getBoundingClientRect()
  const look = getComputedStyle(button)
  const a = box.width / 2
  const b = box.height / 2
  const c = Math.max(a - b, 0)
  // The border's centre line, half its width inside the edge.
  const border = parseFloat(look.borderTopWidth) || 0
  const ai = a - border / 2
  const bi = b - border / 2
  const paper = look.backgroundColor
  // On dark paper a fold reads by catching the light; on light paper, by its shadow.
  const light = lightness(paper)
  const dark = light < 0.5
  // Near-black paper needs more light on it to read against a dark page.
  const lift = light < 0.12 ? 1.8 : 1
  const FLAP = dark ? 18 * lift : -16
  const BACK = dark ? 26 * lift : -20
  const NEAR = 18 * lift
  const FAR = dark ? 6 * lift : -12
  const edge = dark ? `color-mix(in oklab, ${paper}, white 34%)` : look.borderTopColor
  const tone = (shade: number) =>
    Math.abs(shade) < 0.5
      ? paper
      : `color-mix(in oklab, ${paper}, ${shade > 0 ? 'white' : 'black'} ${Math.abs(shade).toFixed(1)}%)`

  // The finished plane, drawn in a 160 × 100 box and centred on the button.
  const PW = Math.min(170, Math.max(130, box.width * 0.66))
  const s = PW / 160
  const P = (x: number, y: number): Point => [(x - 84) * s, (y - 50) * s]

  const facets: Facet[] = [
    // The keel: hidden along the fold until the wings open.
    {
      at: [
        [[-a, 0], [-a * 0.4, 0], [-a * 0.4, 0], [-a, 0]],
        [[-a, 0], [-a * 0.4, 0], [-a * 0.4, 0], [-a, 0]],
        [[-a, 0], [-a * 0.4, 0], [-a * 0.4, 0], [-a, 0]],
        [[-a, b * 0.15], [-a * 0.4, b * 0.15], [-a * 0.4, b * 0.15], [-a, b * 0.15]],
        [P(64, 60), P(100, 93), P(84, 70), P(84, 70)],
      ],
      shade: [-36, -36, -36, -36, -38],
      show: [0, 0, 0, 0, 1],
    },
    // The bottom half, which becomes the far wing.
    {
      at: [
        [[-a, 0], [a, 0], [c, b], [-a, b]],
        [[-a, 0], [a, 0], [c, b], [-a, b]],
        [[-a, 0], [a, 0], [c, b], [-a, b]],
        [[-a, 0], [a, 0], [c, b], [-a, b]],
        [P(64, 60), P(156, 8), P(128, 50), P(100, 93)],
      ],
      shade: [0, 0, 0, 0, FAR],
      show: [1, 1, 1, 1, 1],
      edge: [0, 0, 1, 1, 1],
    },
    // The bottom-right corner, folded in over the bottom half.
    {
      at: [
        [[c, b], [a, b], [a, 0], [a, 0]],
        [[c, b], [a, b], [a, 0], [a, 0]],
        [[c, b], [c, 0], [a, 0], [a, 0]],
        [[c, b], [c, 0], [a, 0], [a, 0]],
        [P(128, 50), P(142, 29), P(156, 8), P(156, 8)],
      ],
      shade: [0, 0, FLAP, FLAP, FLAP],
      show: [1, 1, 1, 1, 0],
      edge: [0, 0, 1, 1, 1],
    },
    // The top half: folds down over the bottom, then becomes the near wing.
    {
      at: [
        [[-a, -b], [c, -b], [a, 0], [-a, 0]],
        [[-a, -b], [c, -b], [a, 0], [-a, 0]],
        [[-a, -b], [c, -b], [a, 0], [-a, 0]],
        [[-a, b], [c, b], [a, 0], [-a, 0]],
        [P(4, 50), P(110, 21), P(156, 8), P(64, 60)],
      ],
      shade: [0, 0, 0, BACK, NEAR],
      show: [1, 1, 1, 1, 1],
      edge: [0, 0, 1, 1, 1],
    },
    // The top-right corner, folded in; it goes under when the sheet folds in half.
    {
      at: [
        [[c, -b], [a, -b], [a, 0], [a, 0]],
        [[c, -b], [a, -b], [a, 0], [a, 0]],
        [[c, -b], [c, 0], [a, 0], [a, 0]],
        [[c, b], [c, 0], [a, 0], [a, 0]],
        [P(110, 21), P(132, 15), P(156, 8), P(156, 8)],
      ],
      shade: [0, 0, FLAP, FLAP, FLAP],
      show: [1, 1, 1, 0, 0],
      edge: [0, 0, 1, 1, 1],
    },
    // The button's border: the outline of the sheet until it folds in half.
    {
      at: [
        [[-ai, -bi], [c, -bi], [ai, -bi], [ai, bi], [c, bi], [-ai, bi]],
        [[-ai, -bi], [c, -bi], [ai, -bi], [ai, bi], [c, bi], [-ai, bi]],
        [[-ai, -bi], [c, -bi], [ai, 0], [ai, 0], [c, bi], [-ai, bi]],
        [[-ai, bi], [c, bi], [ai, 0], [ai, 0], [c, bi], [-ai, bi]],
        [[-ai, bi], [c, bi], [ai, 0], [ai, 0], [c, bi], [-ai, bi]],
      ],
      shade: [0, 0, 0, 0, 0],
      show: [1, 1, 1, 0, 0],
      line: true,
      closed: true,
    },
    // The centre crease: faint once the corners are in, sharp on the finished plane.
    {
      at: [
        [[-a, 0], [a, 0]],
        [[-a, 0], [a, 0]],
        [[-a, 0], [a, 0]],
        [[-a, 0], [a, 0]],
        [P(64, 60), P(156, 8)],
      ],
      shade: [0, 0, 0, 0, 0],
      show: [0, 0, 0.45, 0, 1],
      line: true,
    },
  ]

  // A frame big enough for the sheet and the plane, centred on the button.
  const X = Math.max(a, PW * 0.55) + 24
  const Y = Math.max(b, PW * 0.36) + 24
  const NS = 'http://www.w3.org/2000/svg'
  const plane = document.createElement('div')
  plane.setAttribute('aria-hidden', 'true')
  plane.className = 'paper-plane'
  Object.assign(plane.style, { left: `${box.left + a}px`, top: `${box.top + b}px`, width: '0', height: '0' })

  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', `${-X} ${-Y} ${2 * X} ${2 * Y}`)
  Object.assign(svg.style, {
    position: 'absolute',
    left: `${-X}px`,
    top: `${-Y}px`,
    width: `${2 * X}px`,
    height: `${2 * Y}px`,
    overflow: 'visible',
  })

  // The pill's round ends, which square up as it becomes a sheet.
  const clipId = `paper-${Math.random().toString(36).slice(2)}`
  const clip = document.createElementNS(NS, 'clipPath')
  clip.id = clipId
  const rounded = document.createElementNS(NS, 'rect')
  rounded.setAttribute('x', `${-a}`)
  rounded.setAttribute('y', `${-b}`)
  rounded.setAttribute('width', `${2 * a}`)
  rounded.setAttribute('height', `${2 * b}`)
  clip.append(rounded)
  const defs = document.createElementNS(NS, 'defs')
  defs.append(clip)

  const sheet = document.createElementNS(NS, 'g')
  const group = document.createElementNS(NS, 'g')
  group.setAttribute('clip-path', `url(#${clipId})`)
  sheet.append(group)
  const shapes = facets.map((facet) => {
    const el = document.createElementNS(NS, facet.line && !facet.closed ? 'polyline' : 'polygon')
    el.setAttribute('stroke', facet.closed ? look.borderTopColor : edge)
    el.setAttribute('stroke-width', facet.closed ? `${border}` : facet.line ? '1.4' : '1.8')
    el.setAttribute('stroke-linejoin', 'round')
    el.setAttribute('stroke-linecap', 'round')
    if (facet.line) el.setAttribute('fill', 'none')
    // The border is drawn whole, so it stays out of the clip that rounds the fills.
    ;(facet.closed ? sheet : group).append(el)
    return el
  })
  svg.append(defs, sheet)

  // The label, lifted off before the folding starts.
  const label = document.createElement('div')
  Object.assign(label.style, {
    position: 'absolute',
    left: `${-a}px`,
    top: `${-b}px`,
    width: `${2 * a}px`,
    height: `${2 * b}px`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: look.columnGap,
    color: look.color,
    fontFamily: look.fontFamily,
    fontSize: look.fontSize,
    fontWeight: look.fontWeight,
    lineHeight: look.lineHeight,
    letterSpacing: look.letterSpacing,
    whiteSpace: 'nowrap',
  })
  label.append(...Array.from(button.cloneNode(true).childNodes))

  plane.append(svg, label)
  document.body.append(plane)
  button.style.visibility = 'hidden'

  label.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(0.96)' }], {
    duration: 200,
    easing: 'cubic-bezier(0.4, 0, 1, 1)',
    fill: 'forwards',
  })

  /** Draws the sheet `ms` after the press. */
  const draw = (ms: number) => {
    let seg = AT.findIndex((end, i) => i > 0 && ms < end) - 1
    if (seg < 0) seg = AT.length - 2
    const raw = clamp((ms - AT[seg]) / (AT[seg + 1] - AT[seg]))
    const t = EASE[seg](raw)
    // Opacity changes while a facet is edge-on, not across the whole fold.
    const o = clamp((raw - 0.35) / 0.3)

    const round = b * (1 - inOut(clamp(ms / AT[1])))
    facets.forEach((facet, i) => {
      if (facet.closed && ms < AT[1]) {
        shapes[i].setAttribute('points', pill(ai, bi, Math.max(round - border / 2, 0)))
        return
      }
      const from = facet.at[seg]
      const to = facet.at[seg + 1]
      shapes[i].setAttribute(
        'points',
        from.map((p, k) => `${lerp(p[0], to[k][0], t).toFixed(2)},${lerp(p[1], to[k][1], t).toFixed(2)}`).join(' '),
      )
      if (!facet.line) shapes[i].setAttribute('fill', tone(lerp(facet.shade[seg], facet.shade[seg + 1], clamp(t))))
      shapes[i].setAttribute('opacity', lerp(facet.show[seg], facet.show[seg + 1], o).toFixed(3))
      if (facet.edge) shapes[i].setAttribute('stroke-opacity', lerp(facet.edge[seg], facet.edge[seg + 1], o).toFixed(3))
    })

    // The round ends square up as the label leaves.
    rounded.setAttribute('rx', `${round}`)
    if (ms >= AT[1]) group.removeAttribute('clip-path')

    // The sheet lifts off the page while it is folded, and tips into flight.
    const lift = Math.sin(clamp(ms / AT[4]) * Math.PI)
    const tip = inOut(clamp((ms - AT[3]) / (AT[4] - AT[3])))
    sheet.setAttribute(
      'transform',
      `translate(0 ${(-6 * lift).toFixed(2)}) rotate(${(-3 * lift - 2 * tip).toFixed(2)}) scale(${(1 + 0.05 * lift).toFixed(3)})`,
    )
  }

  const start = performance.now()
  const frame = (now: number) => {
    const ms = now - start
    draw(Math.min(ms, AT[4]))
    if (ms < AT[4]) requestAnimationFrame(frame)
  }
  draw(0)
  requestAnimationFrame(frame)

  // The plane pulls back, then flies off in an arc to the top right.
  const cx = box.left + a
  const cy = box.top + b
  const dx = window.innerWidth - cx + 220
  const dy = -(cy + 220)
  const at = (tx: number, ty: number, turn: number, scale: number) =>
    `translate(${tx}px, ${ty}px) rotate(${turn}deg) scale(${scale})`
  const flight = plane.animate(
    [
      { transform: at(0, 0, 0, 1), opacity: 1 },
      { transform: at(-24, 10, 6, 1.02), opacity: 1, offset: 0.16, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
      { transform: at(dx * 0.4, dy * 0.12, -6, 0.96), opacity: 1, offset: 0.58 },
      { transform: at(dx, dy, -14, 0.7), opacity: 0.9 },
    ],
    { duration: FLIGHT_FOR, delay: FLIGHT_AT, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
  )

  // The page dims under the plane, then the next one takes its place.
  const fade = page?.animate(
    [
      { opacity: 1, filter: 'blur(0)', transform: 'none' },
      { opacity: 0, filter: 'blur(6px)', transform: 'scale(0.985)' },
    ],
    { duration: 420, delay: FADE_AT, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
  )

  // Somewhere else already (Back, or a link pressed meanwhile): don't pull the person away from it.
  const from = location.href
  window.setTimeout(() => {
    button.style.visibility = ''
    if (location.href !== from) {
      flight.cancel()
      fade?.cancel()
      return
    }
    go()
  }, GO_AT)

  flight.finished
    .catch(() => {})
    .finally(() => {
      plane.remove()
      flying = false
    })
}
