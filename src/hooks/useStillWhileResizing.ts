import { useEffect } from 'react'

/**
 * Marks the page as resizing while the main column changes width (the question
 * panel opening or closing, the side menu folding, a window dragged), and for a
 * moment after. The sliding highlights in menus and chip rows only glide when
 * the choice changes; while the layout moves they follow it at once, instead of
 * trailing behind and spilling over their neighbours.
 */
export function useStillWhileResizing(target: () => Element | null) {
  useEffect(() => {
    const node = target()
    if (!node || typeof ResizeObserver === 'undefined') return
    const root = document.documentElement
    let settle = 0
    let last = node.getBoundingClientRect().width
    const observer = new ResizeObserver(() => {
      const next = node.getBoundingClientRect().width
      if (next === last) return
      last = next
      root.dataset.resizing = ''
      window.clearTimeout(settle)
      settle = window.setTimeout(() => delete root.dataset.resizing, 250)
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      window.clearTimeout(settle)
      delete root.dataset.resizing
    }
    // The target is looked up once, after the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
