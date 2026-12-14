import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

/** One of a few things to look at. On a phone the row scrolls sideways, so the results stay near the top. */
export function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="chip-slide -mx-4 flex snap-x [--slide-bg:var(--color-brand)] [--slide-radius:var(--radius-field)] gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] @2xl:mx-0 @2xl:flex-wrap @2xl:overflow-visible @2xl:px-0"
    >
      {children}
    </div>
  )
}

export function Choice({
  selected,
  onSelect,
  title,
  note,
}: {
  selected: boolean
  onSelect: () => void
  title: string
  note: ReactNode
}) {
  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'min-h-16 shrink-0 snap-start scroll-mx-4 rounded-field border-[1.5px] border-text px-5 py-3 text-left transition-[background-color,color,scale] duration-150 active:scale-[0.98]',
        selected ? 'bg-brand text-on-brand' : 'bg-panel hover:bg-panel-raised',
      )}
    >
      <span className="block text-small leading-snug font-semibold">{title}</span>
      <span className={cn('block text-micro leading-snug', selected ? 'text-brand-muted' : 'text-haze')}>{note}</span>
    </button>
  )
}
