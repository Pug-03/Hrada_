import { Fragment } from 'react'

/**
 * Every number gets figures of one width, including the ones inside sentences
 * the scoring engine writes ("Workload 92% is above 85%"), so the digits are
 * split out here rather than restructuring every explanation into fragments.
 */
// The space after a number belongs to the sentence, so it stays outside the span.
const SPLIT_NUMERIC = /(\d+(?:[.,]\d+)*%?)/g
// Separate, non-global copy: a /g regex carries lastIndex between .test calls.
const IS_NUMERIC = /^\d+(?:[.,]\d+)*%?$/

export function NumericText({ children }: { children: string }) {
  const parts = children.split(SPLIT_NUMERIC)
  return (
    <>
      {parts.map((part, i) =>
        IS_NUMERIC.test(part) ? (
          <span key={i} className="num">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
