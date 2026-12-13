/**
 * The pressed button becomes a sheet of paper and folds itself into a paper
 * plane: the label lifts off, the top half folds down over the bottom, the
 * folded strip draws in and a plane opens out of it in the button's colours,
 * which pulls back once and flies off the top right. The page fades under it, and the
 * next screen eases in while the plane is still leaving.
 *
 * Reduced motion, or a browser without the Web Animations API, goes straight on.
 */
let flying = false

const FOLD_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)'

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
  const W = box.width
  const H = box.height
  const R = H / 2
  const paper = look.backgroundColor
  const edge = look.borderTopColor
  const edgeWidth = look.borderTopWidth
  // The back of the paper, seen once the top half has folded over.
  const back = `color-mix(in oklab, ${paper} 78%, black)`

  const sheet = document.createElement('div')
  sheet.setAttribute('aria-hidden', 'true')
  sheet.className = 'paper-sheet'
  Object.assign(sheet.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${W}px`,
    height: `${H}px`,
    // The dart's middle, so it turns about itself in flight.
    transformOrigin: `${W * 0.51}px ${H * 0.75}px`,
  })

  const half = (which: 'top' | 'bottom') => {
    const el = document.createElement('div')
    Object.assign(el.style, {
      position: 'absolute',
      left: '0',
      width: `${W}px`,
      height: `${H / 2}px`,
      top: which === 'top' ? '0' : `${H / 2}px`,
      background: paper,
      border: `${edgeWidth} solid ${edge}`,
      [which === 'top' ? 'borderBottom' : 'borderTop']: 'none',
      borderRadius: which === 'top' ? `${R}px ${R}px 0 0` : `0 0 ${R}px ${R}px`,
      transformOrigin: 'bottom center',
      boxSizing: 'border-box',
    })
    return el
  }
  const bottom = half('bottom')
  const top = half('top')

  const label = document.createElement('div')
  Object.assign(label.style, {
    position: 'absolute',
    inset: '0',
    display: 'grid',
    placeItems: 'center',
    color: look.color,
    font: look.font,
    letterSpacing: look.letterSpacing,
    whiteSpace: 'nowrap',
  })
  label.textContent = button.textContent

  sheet.append(bottom, top, label)
  document.body.append(sheet)
  button.style.visibility = 'hidden'

  // The plane the strip becomes: two wings and a keel, lit from above, in the
  // button's own colours so it reads as the same sheet, folded.
  const tone = (mix: string) => `color-mix(in oklab, ${paper} ${mix})`
  const PW = Math.min(160, Math.max(124, W * 0.62))
  const plane = document.createElement('div')
  plane.setAttribute('aria-hidden', 'true')
  plane.className = 'paper-plane'
  const cx = box.left + W / 2
  const cy = box.top + H * 0.75
  Object.assign(plane.style, { left: `${cx}px`, top: `${cy}px`, width: `${PW}px`, height: `${PW * 0.625}px` })
  plane.innerHTML = `<svg viewBox="0 0 160 100" width="100%" height="100%" fill="none" stroke="${edge}" stroke-width="2.2" stroke-linejoin="round">
    <path d="M64 60 100 93 84 70Z" fill="${tone('62%, black')}"/>
    <path d="M64 60 156 8 100 93Z" fill="${tone('86%, black')}"/>
    <path d="M4 50 156 8 64 60Z" fill="${tone('80%, white')}"/>
    <path d="M64 60 156 8" stroke-width="1.6"/>
  </svg>`
  document.body.append(plane)

  // 1. The label lifts off the paper.
  label.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], {
    duration: 180,
    easing: 'ease-in',
    fill: 'forwards',
  })

  // 2. The top half folds down over the bottom; past upright, its back shows.
  top.animate(
    [
      { transform: 'perspective(700px) rotateX(0deg)', background: paper, offset: 0 },
      { transform: 'perspective(700px) rotateX(-89deg)', background: paper, offset: 0.5 },
      { transform: 'perspective(700px) rotateX(-91deg)', background: back, offset: 0.51 },
      { transform: 'perspective(700px) rotateX(-180deg)', background: back, offset: 1 },
    ],
    { duration: 360, delay: 120, easing: FOLD_EASE, fill: 'forwards' },
  )

  // 3. The folded strip draws in on itself, and the plane opens out of it.
  sheet.style.transformOrigin = `${W / 2}px ${H * 0.75}px`
  sheet.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(0.4, 0.7) rotate(-6deg)', opacity: 0 },
    ],
    { duration: 220, delay: 470, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
  )
  const at = (tx: number, ty: number, turn: number, sx: number, sy = sx) =>
    `translate(-50%, -50%) translate(${tx}px, ${ty}px) rotate(${turn}deg) scale(${sx}, ${sy})`
  plane.animate(
    [
      { transform: at(0, 0, 6, 0.5, 0.15), opacity: 0 },
      { transform: at(0, -4, -4, 1.08), opacity: 1, offset: 0.65 },
      { transform: at(0, 0, -2, 1), opacity: 1 },
    ],
    { duration: 380, delay: 520, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'both' },
  )

  // 4. The plane pulls back, then flies off in an arc to the top right.
  const dx = window.innerWidth - cx + 200
  const dy = -(cy + 200)
  const flight = plane.animate(
    [
      { transform: at(0, 0, -2, 1), opacity: 1 },
      { transform: at(-26, 10, 5, 1.02), opacity: 1, offset: 0.16, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
      { transform: at(dx * 0.42, dy * 0.14, -8, 0.95), opacity: 1, offset: 0.6 },
      { transform: at(dx, dy, -16, 0.7), opacity: 0.9 },
    ],
    { duration: 1150, delay: 940, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
  )

  // 5. The page dims under the plane, then the next one takes its place.
  page?.animate(
    [
      { opacity: 1, filter: 'blur(0)', transform: 'none' },
      { opacity: 0, filter: 'blur(6px)', transform: 'scale(0.985)' },
    ],
    { duration: 420, delay: 1220, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
  )

  window.setTimeout(() => {
    go()
    button.style.visibility = ''
  }, 1660)

  flight.finished
    .catch(() => {})
    .finally(() => {
      sheet.remove()
      plane.remove()
      flying = false
    })
}
