import { cn } from '@/lib/cn'

interface NumProps {
  value: number
  decimals?: number
  suffix?: string
  prefix?: string
  className?: string
}

/**
 * The only way a number reaches the screen. Everything routes through here so
 * §14.8 (mono, tabular-nums, everywhere) cannot be forgotten in one component.
 */
export function Num({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  className,
}: NumProps) {
  return (
    <span className={cn('num font-semibold', className)}>
      {prefix}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  )
}
