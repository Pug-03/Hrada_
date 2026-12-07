import { GraduationCap, LayoutDashboard, UserPlus, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { ORG } from '@/data/employees'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n'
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
    section,
  }
}

const link = (active: boolean) =>
  cn(
    'rounded-full transition-colors duration-150',
    active ? 'bg-lime font-semibold text-on-lime' : 'text-haze hover:bg-panel-raised hover:text-text',
  )

/** The same, on the brand-green side bars. */
const brandLink = (active: boolean) =>
  cn(
    'rounded-full transition-colors duration-150',
    active ? 'bg-lime font-semibold text-on-lime' : 'text-brand-muted hover:bg-on-brand/10 hover:text-on-brand',
  )

/** 1024px and up: every group, with its screens listed when there is more than one. */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const t = useT()
  const active = useActive()
  return (
    <div className="hidden w-64 shrink-0 bg-brand lg:block">
    <aside className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 py-6 text-on-brand">
      <div className="px-3 pb-8">
        <p className="text-section font-bold">HRADA</p>
        <p className="mt-0.5 text-micro text-brand-muted">
          {ORG.name} · <NumericText>{t('app.headcount', { count: ORG.totalHeadcount })}</NumericText>
        </p>
      </div>
      <nav aria-label={t('nav.main')} className="flex flex-col gap-1">
        {groups.map((group) => {
          const Icon = ICON[group.key]
          const single = group.items.length === 1
          return (
            <div key={group.key}>
              <Link
                to={group.items[0].to}
                aria-current={single && active.isGroup(group) ? 'page' : undefined}
                className={cn('flex min-h-11 items-center gap-3 px-4 text-body', brandLink(single && active.isGroup(group)))}
              >
                <Icon size={18} aria-hidden />
                {t(group.labelKey)}
              </Link>
              {single
                ? null
                : group.items.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      aria-current={active.isItem(item.to) ? 'page' : undefined}
                      className={cn('mt-0.5 ml-8 flex min-h-9 items-center px-4 text-small pointer-coarse:min-h-11', brandLink(active.isItem(item.to)))}
                    >
                      {t(item.labelKey)}
                    </Link>
                  ))}
            </div>
          )
        })}
      </nav>
      <p className="mt-auto px-3 pt-4 text-micro leading-relaxed text-brand-muted">{t('app.principle')}</p>
    </aside>
    </div>
  )
}

function GroupLinks({
  groups,
  className,
  onBrand = false,
}: {
  groups: NavGroup[]
  className: string
  onBrand?: boolean
}) {
  const t = useT()
  const active = useActive()
  return groups.map((group) => {
    const Icon = ICON[group.key]
    const current = active.isGroup(group)
    return (
      <Link
        key={group.key}
        to={group.items[0].to}
        aria-current={current ? 'page' : undefined}
        className={cn(
          'flex flex-col items-center justify-center gap-1 rounded-2xl text-center text-micro leading-snug',
          onBrand ? brandLink(current) : link(current),
          'rounded-2xl',
          className,
        )}
      >
        <Icon size={20} aria-hidden />
        {t(group.labelKey)}
      </Link>
    )
  })
}

/** 640 to 1023px: icons with short names. */
export function NavRail({ groups }: { groups: NavGroup[] }) {
  const t = useT()
  return (
    <div className="hidden w-24 shrink-0 bg-brand sm:block lg:hidden">
      <aside className="sticky top-0 h-screen px-2 py-5">
        <nav aria-label={t('nav.main')} className="flex flex-col gap-2">
          <GroupLinks groups={groups} onBrand className="min-h-16 px-1" />
        </nav>
      </aside>
    </div>
  )
}

/** Under 640px: the same groups along the bottom, under the thumb. */
export function BottomNav({ groups }: { groups: NavGroup[] }) {
  const t = useT()
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-line bg-panel px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:hidden"
    >
      <GroupLinks groups={groups} className="min-h-14 flex-1" />
    </nav>
  )
}

/** The other screens in the current group, wherever the sidebar is not there to list them. */
export function SubNav({ groups }: { groups: NavGroup[] }) {
  const t = useT()
  const active = useActive()
  const group = groups.find(active.isGroup)
  if (!group || group.items.length < 2) return null
  return (
    <nav aria-label={t('nav.sub')} className="mb-6 flex gap-1 overflow-x-auto pb-1 lg:hidden">
      {group.items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          aria-current={active.isItem(item.to) ? 'page' : undefined}
          className={cn(
            'flex min-h-11 shrink-0 items-center px-4 text-small',
            active.isItem(item.to) ? '' : 'bg-panel',
            link(active.isItem(item.to)),
          )}
        >
          {t(item.labelKey)}
        </Link>
      ))}
    </nav>
  )
}
