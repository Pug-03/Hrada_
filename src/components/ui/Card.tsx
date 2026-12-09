import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

import { NumericText } from './NumericText'

// No boxes: a section sits on the page and a hairline above it sets it apart.
const tones = {
  flat: 'border-t border-line-strong',
  raised: 'border-t border-line-strong',
  quiet: 'border-t border-line-strong',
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
  return <div className={cn('rule-top', tones[tone], className)}>{children}</div>
}

export function CardHeader({ title, hint, right }: { title: string; hint?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pt-6 pb-4">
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
