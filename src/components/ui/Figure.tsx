import type { ReactNode } from 'react'

import { NumericText } from './NumericText'

/** A row of big figures. Space and one hairline set them apart, not boxes. */
export function Figures({ children }: { children: ReactNode }) {
  return (
    <div>
      <dl className="-mb-8 grid grid-cols-2 gap-x-5 @2xl:gap-x-10 @4xl:grid-cols-4">{children}</dl>
    </div>
  )
}

export function Figure({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="row-span-3 grid grid-rows-subgrid border-t border-line-strong pt-4 pb-8">
      <dt className="text-small font-semibold">
        <NumericText>{label}</NumericText>
      </dt>
      <dd className="mt-1 text-title leading-snug font-semibold tracking-[-0.01em]">{value}</dd>
      {note ? (
        <dd className="mt-1 text-small text-haze">{typeof note === 'string' ? <NumericText>{note}</NumericText> : note}</dd>
      ) : null}
    </div>
  )
}
