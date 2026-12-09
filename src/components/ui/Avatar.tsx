import type { Employee } from '@/data/types'
import { cn } from '@/lib/cn'
import { useName } from '@/lib/i18n'
import { departmentColor } from '@/lib/theme'

/** The first letter a reader would say: Thai writes some vowels before the consonant. */
export function initialOf(name: string): string {
  return name.replace(/^[เแโใไ]/, '').slice(0, 1)
}

const sizes = {
  sm: 'size-8 text-micro',
  md: 'size-11 text-body',
  lg: 'size-20 text-[2rem]',
}

export function Avatar({
  person,
  size = 'md',
  className,
  travels = false,
}: {
  person: Pick<Employee, 'name' | 'nameLatin'> & { department?: string }
  size?: keyof typeof sizes
  className?: string
  /** The one on the person's own page, which the pressed dot or card moves into. */
  travels?: boolean
}) {
  const name = useName()
  return (
    <span
      aria-hidden
      data-avatar
      className={cn(
        'grid shrink-0 place-items-center rounded-full leading-none font-semibold text-panel',
        sizes[size],
        className,
      )}
      style={{
        backgroundColor: person.department ? departmentColor(person.department) : 'var(--color-haze)',
        viewTransitionName: travels ? 'person' : undefined,
      }}
    >
      {initialOf(name(person))}
    </span>
  )
}

/** Marks the pressed avatar, so the page change carries it across. */
export function carryAvatar(from: HTMLElement) {
  const avatar = from.matches('[data-avatar]') ? from : from.querySelector<HTMLElement>('[data-avatar]')
  if (!avatar) return
  avatar.style.viewTransitionName = 'person'
  avatar.dataset.carried = ''
}
