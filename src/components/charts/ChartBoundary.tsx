import type { ReactNode } from 'react'

import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { useI18n } from '@/lib/i18n'

function LoadError({ height }: { height: number }) {
  const { t } = useI18n()
  return (
    <p role="alert" style={{ height }} className="text-small text-haze">
      {t('chart.loadError')}
    </p>
  )
}

/** A failed chunk request would otherwise take the whole screen with it. */
export function ChartBoundary({ height, children }: { height: number; children: ReactNode }) {
  return <ErrorBoundary fallback={<LoadError height={height} />}>{children}</ErrorBoundary>
}
