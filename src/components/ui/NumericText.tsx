import { Fragment } from 'react'

/**
 * Every number gets figures of one width, including the ones inside sentences
 * the scoring engine writes ("Workload 92% is above 85%"), so the digits are
 * split out here rather than restructuring every explanation into fragments.
 */
// The space after a number belongs to the sentence, so it stays outside the span.
const SPLIT_NUMERIC = /(\d+(?:[.,]\d+)*%?|(?:[ก-๙]+|[A-Z][a-z]+)\u00a0[ก-ฮA-Z]\.)/g
// Separate, non-global copy: a /g regex carries lastIndex between .test calls.
const IS_NUMERIC = /^\d+(?:[.,]\d+)*%?$/
const IS_NAME = /\u00a0[ก-ฮA-Z]\.$/

/** A name keeps its initial, and a separating dot never starts a line. */
const keepTogether = (text: string) =>
  text.replace(/ (?=[ก-ฮA-Z]\.(?:\s|$|[,)]))/g, '\u00a0').replaceAll(' · ', '\u00a0· ')

export function NumericText({ children }: { children: string }) {
  const parts = keepTogether(children).split(SPLIT_NUMERIC)
  return (
    <>
      {parts.map((part, i) =>
        IS_NUMERIC.test(part) ? (
          <span key={i} className="num">
            {part}
          </span>
        ) : IS_NAME.test(part) ? (
          // A browser's Thai dictionary knows no names and would split one in two.
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  )
}
