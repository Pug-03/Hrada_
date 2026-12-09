import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'

import { useToast } from '@/store/toast'

/**
 * §5 — confirmation slides in from the top right and dismisses itself. The
 * wording mirrors the button that caused it, so "Schedule Interview" produces
 * "Interview scheduled" rather than a generic success message.
 */
export function ToastHost() {
  const toasts = useToast((s) => s.toasts)
  const dismiss = useToast((s) => s.dismiss)
  const reduced = useReducedMotion()

  return (
    <div className="pointer-events-none fixed inset-x-4 top-20 z-50 flex flex-col items-center gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout={!reduced}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={reduced ? { duration: 0.12 } : { type: 'spring', stiffness: 300, damping: 26 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-brand py-3 pr-6 pl-4 text-small font-semibold text-on-brand shadow-float"
            onClick={() => dismiss(toast.id)}
            role="status"
          >
            <motion.span
              initial={reduced ? false : { scale: 0.4 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 14, delay: 0.05 }}
              className="grid size-5 place-items-center rounded-full bg-accent text-on-accent"
            >
              <Check size={12} strokeWidth={3} />
            </motion.span>
            {toast.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
