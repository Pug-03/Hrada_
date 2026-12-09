import { useEffect, useRef, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * The one overlay in the product: a native modal dialog. The browser keeps
 * focus inside, closes on Escape or the phone's back gesture, returns focus to
 * the opener, and stops a tap outside from reaching what is underneath.
 */
export function Dialog({
  open,
  onClose,
  label,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Keeps the last content on screen while the dialog is leaving.
  const last = useRef<ReactNode>(null)
  if (open) last.current = children

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // The browser would focus the first item and ring it even after a click;
      // the dialog itself takes focus, and Tab still reaches the first item.
      dialog.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      // Also what makes Android's back gesture close it.
      {...{ closedby: 'any' }}
      className={className}
      onClose={() => open && onClose()}
      // Safari has no closedby yet: a press on the backdrop lands on the dialog itself, outside its box.
      onClick={(e) => {
        if (e.target !== ref.current) return
        const box = ref.current.getBoundingClientRect()
        const inside =
          e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
        if (!inside) onClose()
      }}
    >
      {open ? children : last.current}
    </dialog>
  )
}

/** A small menu under the button that opened it; a bottom sheet on a phone. */
export function Menu({
  open,
  onClose,
  label,
  className,
  children,
}: {
  open: boolean
  onClose: () => void
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <Dialog open={open} onClose={onClose} label={label} className={cn('menu', className)}>
      <div className="min-h-0 overflow-y-auto overscroll-contain p-2">{children}</div>
    </Dialog>
  )
}
