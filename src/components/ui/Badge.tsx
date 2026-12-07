import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

type Tone = 'neutral' | 'sky' | 'signal' | 'warn' | 'critical' | 'muted'

const tones: Record<Tone, string> = {
  neutral: 'bg-panel-raised text-text',
  sky: 'bg-sky/12 text-sky',
  signal: 'bg-signal/14 text-sky',
  warn: 'bg-warn/12 text-warn',
  critical: 'bg-critical/12 text-critical',
  muted: 'bg-transparent text-haze ring-1 ring-inset ring-line',
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-micro leading-5 font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
