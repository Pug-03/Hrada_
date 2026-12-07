import { Component, type ReactNode } from 'react'

import { useI18n } from '@/lib/i18n'

function LoadError({ height }: { height: number }) {
  const { t } = useI18n()
  return (
    <p role="alert" style={{ height }} className="text-small text-haze">
      {t('chart.loadError')}
    </p>
  )
}

/** A failed chunk request would otherwise unmount the whole app. */
export class ChartBoundary extends Component<{ height: number; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <LoadError height={this.props.height} /> : this.props.children
  }
}
