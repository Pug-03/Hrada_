import { GraduationCap, LayoutDashboard, MessageCircle, UserPlus, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { ORG } from '@/data/employees'
import { cn } from '@/lib/cn'
import { useI18n, useT } from '@/lib/i18n'
import type { NavGroup, NavGroupKey } from '@/lib/permissions'

import { NumericText } from '../ui/NumericText'

const ICON: Record<NavGroupKey, LucideIcon> = {
  overview: LayoutDashboard,
  people: Users,
  hiring: UserPlus,
  teams: UsersRound,
  growth: GraduationCap,
}

function useActive() {
  const { pathname } = useLocation()
  const section = `/${pathname.split('/')[1]}`
  return {
    isItem: (to: string) => to === section,
    isGroup: (group: NavGroup) => group.items.some((item) => item.to === section),
  }
}

/** From 768px. Names sit under the icons until there is room for them alongside. */
export function SideNav({
  groups,
  compact,
  asking,
  onAsk,
}: {
  groups: NavGroup[]
  compact: boolean
  /** The question panel opens from the same rail as the screens. */
  asking: boolean
  onAsk: () => void
}) {
  const { t, locale } = useI18n()
  const active = useActive()
  // With the question panel open, the names wait for a wider screen.
  const wide = compact
    ? { box: '2xl:w-60 2xl:px-4', row: '2xl:min-h-12 2xl:flex-row 2xl:gap-3 2xl:px-4 2xl:text-body', only: '2xl:block', center: '2xl:text-left 2xl:px-4' }
    : { box: 'xl:w-60 xl:px-4', row: 'xl:min-h-12 xl:flex-row xl:gap-3 xl:px-4 xl:text-body', only: 'xl:block', center: 'xl:text-left xl:px-4' }
  return (
    <div className={cn('sticky top-0 flex h-dvh w-24 shrink-0 flex-col overflow-y-auto px-2 py-4 transition-[width,padding] duration-[360ms] ease-(--ease-out) max-md:hidden', wide.box)}>
      <Link
        to="/"
        className={cn('flex min-h-11 flex-col justify-center rounded-lg text-center text-body font-bold tracking-tight', wide.center)}
      >
        HRADA
      </Link>
      <nav aria-label={t('nav.main')} className="mt-6 flex flex-col gap-1">
        {groups.map((group) => {
          const Icon = ICON[group.key]
          const current = active.isGroup(group)
          return (
            <Link
              key={group.key}
              to={group.items[0].to}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex min-h-17 flex-col items-center justify-center gap-1 rounded-field text-center text-micro leading-tight transition-colors duration-150',
                current ? 'bg-brand font-semibold text-on-brand' : 'text-haze hover:bg-panel-raised hover:text-text',
                wide.row,
                'justify-center',
                compact ? '2xl:justify-start' : 'xl:justify-start',
              )}
            >
              <Icon size={20} aria-hidden className="shrink-0" />
              {t(group.labelKey)}
            </Link>
          )
        })}
        <button
          id="ask-open"
          type="button"
          onClick={onAsk}
          aria-expanded={asking}
          className={cn(
            'mt-3 flex min-h-17 flex-col items-center justify-center gap-1 rounded-field text-center text-micro leading-tight transition-colors duration-150',
            asking ? 'bg-signal font-semibold text-on-signal' : 'text-sky hover:bg-panel-raised',
            wide.row,
            'justify-center',
            compact ? '2xl:justify-start' : 'xl:justify-start',
          )}
        >
          <MessageCircle size={20} aria-hidden className="shrink-0" />
          {t('ask.open')}
        </button>
      </nav>
      <div className={cn('mt-auto hidden px-4 pt-6 text-micro leading-relaxed text-haze', wide.only)}>
        <p className="font-semibold text-text">{locale === 'th' ? ORG.name : ORG.nameLatin}</p>
        <p>
          <NumericText>{t('app.headcount', { count: ORG.totalHeadcount })}</NumericText>
        </p>
        <p className="mt-3 [@media(max-height:760px)]:hidden">{t('app.principle')}</p>
      </div>
    </div>
  )
}

/** Under 768px: the same groups, under the thumb. */
export function BottomNav({
  groups,
  onAsk,
  asking,
}: {
  groups: NavGroup[]
  /** The question panel sits in the same bar as the screens, not floating over the page. */
  onAsk: () => void
  asking: boolean
}) {
  const t = useT()
  const active = useActive()
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-20 flex gap-0.5 rounded-card bg-panel p-1.5 shadow-float md:hidden"
    >
      {groups.map((group) => {
        const Icon = ICON[group.key]
        const current = active.isGroup(group)
        return (
          <Link
            key={group.key}
            to={group.items[0].to}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.125rem] text-center text-[0.8125rem] leading-tight transition-colors duration-150',
              current ? 'bg-brand font-semibold text-on-brand' : 'text-haze',
            )}
          >
            <Icon size={20} aria-hidden />
            {t(group.labelKey)}
          </Link>
        )
      })}
      <button
        type="button"
        onClick={onAsk}
        aria-haspopup="dialog"
        aria-expanded={asking}
        className={cn(
          'flex min-h-15 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.125rem] text-center text-[0.8125rem] leading-tight transition-colors duration-150',
          asking ? 'bg-signal font-semibold text-on-signal' : 'text-sky',
        )}
      >
        <MessageCircle size={20} aria-hidden />
        {t('ask.open')}
      </button>
    </nav>
  )
}

/** The screens that share a group, as tabs. */
export function SubNav({ groups, className }: { groups: NavGroup[]; className?: string }) {
  const t = useT()
  const active = useActive()
  // The plan and the progress of one person are two tabs about that person.
  const person = new URLSearchParams(useLocation().search).get('person')
  const group = groups.find(active.isGroup)
  if (!group || group.items.length < 2) return null
  return (
    <nav aria-label={t('nav.sub')} className={cn('flex w-fit gap-1 rounded-full bg-panel-raised p-1', className)}>
      {group.items.map((item) => {
        const current = active.isItem(item.to)
        return (
          <Link
            key={item.to}
            to={person ? `${item.to}?person=${person}` : item.to}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex min-h-9 items-center rounded-full px-4 text-small whitespace-nowrap transition-colors duration-150 pointer-coarse:min-h-11',
              current ? 'bg-panel font-semibold text-text' : 'text-haze hover:text-text',
            )}
          >
            {t(item.labelKey)}
          </Link>
        )
      })}
    </nav>
  )
}
