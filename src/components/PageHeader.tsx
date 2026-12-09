import type { ReactNode } from 'react'

import { NumericText } from './ui/NumericText'

/** Every screen opens the same way: what it is, one line on what it helps with, and its main control. */
export function PageHeader({ title, summary, action }: { title: string; summary: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 pt-2 pb-2">
      <div className="min-w-0 max-w-3xl">
        <h1 className="text-display leading-[1.2] font-semibold tracking-[-0.02em]">{title}</h1>
        <p className="mt-3 text-body text-haze">
          {typeof summary === 'string' ? <NumericText>{summary}</NumericText> : summary}
        </p>
      </div>
      {action}
    </div>
  )
}
