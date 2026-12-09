import type { ScoreComponent } from '@/lib/scoring'
import { useMessage, useT } from '@/lib/i18n'

import { Meter } from './Meter'
import { NumericText } from './NumericText'
import { Num } from './Num'

/**
 * §12 — the shared breakdown view. Every score in the product is a weighted
 * sum, and every one of them explains itself with this component, so the
 * explanation always matches the arithmetic that produced the number.
 */
export function ScoreBreakdown({
  components,
  total,
  totalLabel = 'Total',
}: {
  components: ScoreComponent[]
  total: number
  totalLabel?: string
}) {
  const renderMsg = useMessage()
  const t = useT()
  return (
    <div className="space-y-5">
      {components.map((component) => (
        <div key={component.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-small font-semibold">{t(`score.${component.key}`)}</span>
            <span className="text-small text-haze">
              <Num value={component.earned} decimals={1} className="text-sky" />
              <span className="num"> / {component.weight}</span>
            </span>
          </div>
          <Meter value={component.ratio} className="mt-2" />
          <p className="mt-2 text-small text-haze">
            <NumericText>{renderMsg(component.detail)}</NumericText>
          </p>
        </div>
      ))}
      <div className="flex items-baseline justify-between border-t border-line-strong pt-4">
        <span className="text-body font-semibold">{totalLabel}</span>
        <Num value={total} decimals={1} className="text-title leading-none text-sky" />
      </div>
    </div>
  )
}
