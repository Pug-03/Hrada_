import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'

import { ChartBoundary } from './ChartBoundary'

/** `height` matches the chart's own, so nothing below it shifts when it arrives. */
export function lazyChart<P extends object>(
  load: () => Promise<{ default: (props: P) => ReactNode }>,
  height: number,
) {
  const Chart = lazy(load) as unknown as ComponentType<P>
  return function LazyChart(props: P) {
    return (
      <ChartBoundary height={height}>
        <Suspense fallback={<div style={{ height }} aria-hidden />}>
          <Chart {...props} />
        </Suspense>
      </ChartBoundary>
    )
  }
}
