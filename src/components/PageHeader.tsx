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
        {feature ? <p className="text-small font-semibold text-sky">{feature}</p> : null}
        <h1 className="mt-1 text-[1.875rem] leading-[1.3] font-bold sm:text-title">{title}</h1>
        <p className="mt-2 text-body leading-relaxed text-haze">
          {typeof summary === 'string' ? <NumericText>{summary}</NumericText> : summary}
        </p>
      </div>
      {action}
    </div>
  )
}
