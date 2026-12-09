/** Lines a menu's right edge up with the button that opens it. */
export function menuEdge(button: HTMLElement | null) {
  if (!button) return
  const right = document.documentElement.clientWidth - button.getBoundingClientRect().right
  document.documentElement.style.setProperty('--menu-right', `${Math.max(8, right)}px`)
}
