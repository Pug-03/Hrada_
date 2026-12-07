import type { ReactNode } from 'react'

import { NumericText } from './ui/NumericText'

/**
 * Every screen opens the same way: what it is in plain words, the product's
 * own name for it, one line on what it helps with, and the main thing to do.
 */
export function PageHeader({
  title,
  feature,
  summary,
  action,
}: {
  title: string
  feature?: string
  summary: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0 max-w-3xl">
        {feature ? <p className="text-micro text-haze">{feature}</p> : null}
        <h1 className="text-title leading-tight font-semibold text-balance">{title}</h1>
        <p className="mt-1.5 text-body leading-relaxed text-haze">
          {typeof summary === 'string' ? <NumericText>{summary}</NumericText> : summary}
        </p>
      </div>
      {action}
    </div>
  )
}
