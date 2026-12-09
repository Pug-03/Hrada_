import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { useT } from '@/lib/i18n'

import { Dialog } from './Dialog'

/** Every "why this?" in the product opens the same way, because it is the same kind of answer. */
export function SlidePanel({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const t = useT()
  return (
    <Dialog open={open} onClose={onClose} label={title} className="sheet">
      <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
        <div className="min-w-0">
          <h2 className="text-section leading-snug font-semibold">{title}</h2>
          {subtitle ? <p className="mt-1 text-small text-haze">{subtitle}</p> : null}
        </div>
        <button
          onClick={onClose}
          aria-label={t('common.closePanel')}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-panel-raised text-text transition-colors duration-150 hover:bg-line"
        >
          <X size={18} aria-hidden />
        </button>
      </header>
      {/* Focusable, so the arrow keys can scroll a panel that holds nothing to press. */}
      <div
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] -outline-offset-4"
      >
        {children}
      </div>
    </Dialog>
  )
}
