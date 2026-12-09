import { bandFor } from '@/data/skills'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'

/** A skill level as a bar, with a line where the target is. */
export function LevelBar({
  level,
  max = 5,
  required,
  className,
}: {
  level: number
  max?: number
  required?: number
  className?: string
}) {
  const t = useT()
  const meets = required === undefined || level >= required
  return (
    <div
      role="img"
      aria-label={t('scale.barLabel', { level: level.toFixed(1), max, band: t(`bandName.${bandFor(level).name}`) })}
      className={cn('meter relative h-2 w-full rounded-full bg-panel-raised', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-400 ease-out', meets ? 'bg-sky' : 'bg-warn')}
        style={{ width: `${Math.min(100, (level / max) * 100)}%` }}
      />
      {required !== undefined ? (
        <span
          className="absolute top-1/2 h-4 w-0.5 -translate-1/2 rounded-full bg-text"
          style={{ left: `${Math.min(100, (required / max) * 100)}%` }}
          aria-hidden
        />
      ) : null}
    </div>
  )
}
