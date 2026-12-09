import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** Says what to do next rather than reporting that there is nothing here. */
export function EmptyState({ icon: Icon, title, action }: { icon: LucideIcon; title: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-panel px-6 py-16 text-center">
      <Icon size={28} aria-hidden className="text-haze" />
      <p className="max-w-sm text-section leading-snug font-semibold">{title}</p>
      <div className="text-small text-haze">{action}</div>
    </div>
  )
}
