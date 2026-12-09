import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { NumericText } from './NumericText'

// Filled surfaces, no outlines: a surface is set apart by its fill alone.
const tones = {
  flat: 'bg-panel',
  raised: 'bg-panel-raised',
  quiet: 'bg-panel-raised/60',
}

export function Card({
  children,
  className,
  tone = 'flat',
}: {
  children: ReactNode
  className?: string
  tone?: keyof typeof tones
}) {
  return <div className={cn('rounded-card', tones[tone], className)}>{children}</div>
}

export function CardHeader({ title, hint, right }: { title: string; hint?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5 pb-4 sm:px-7 sm:pt-7">
      <div className="min-w-0 flex-1 basis-56">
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
