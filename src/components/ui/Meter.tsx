import { cn } from '@/lib/cn'

/** A plain share of something, 0 to 1. The figure is always written beside it. */
export function Meter({ value, className }: { value: number; className?: string }) {
  return (
    <div aria-hidden className={cn('meter h-2 w-full overflow-hidden rounded-full bg-panel-raised', className)}>
      <div
        className="h-full rounded-full bg-sky transition-[width] duration-400 ease-out"
        style={{ width: `${Math.min(100, value * 100)}%` }}
      />
    </div>
  )
}
