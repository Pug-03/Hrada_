import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { NumericText } from './NumericText'

interface CardProps {
  children: ReactNode
  className?: string
  /**
   * Hierarchy, not decoration. `flat` is a plain surface, `raised` is the one
   * an action lives on, `quiet` recedes. §3.3 warns against giving every card
   * the same radius and shadow regardless of what it holds.
   */
  tone?: 'flat' | 'raised' | 'quiet'
  interactive?: boolean
}

// Filled surfaces, no outlines: a surface is set apart by its fill alone.
const tones = {
  flat: 'bg-panel',
  raised: 'bg-panel-raised',
  quiet: 'bg-panel-raised/60',
}

export function Card({ children, className, tone = 'flat', interactive = false }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[1.25rem]',
        tones[tone],
        interactive &&
          'transition-[background-color,transform] duration-150 hover:bg-panel-raised hover:-translate-y-0.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  hint,
  right,
}: {
  title: string
  /** ReactNode so a hint carrying figures can put them in the mono face. */
  hint?: ReactNode
  right?: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
      <div>
        <h2 className="text-section leading-snug font-semibold">{title}</h2>
        {hint ? (
          <p className="mt-1 text-small text-haze">
            {typeof hint === 'string' ? <NumericText>{hint}</NumericText> : hint}
          </p>
        ) : null}
      </div>
      {right}
    </div>
  )
}
