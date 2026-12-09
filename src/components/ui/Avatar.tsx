import { photoOf } from '@/data/avatars'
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
  person: Pick<Employee, 'name' | 'nameLatin'> & { id?: string; department?: string }
  size?: keyof typeof sizes
  className?: string
  /** The one on the person's own page, which the pressed dot or card moves into. */
  travels?: boolean
}) {
  const name = useName()
  const photo = photoOf(person.id)
  return (
    <span
      aria-hidden
      data-avatar
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full leading-none font-semibold text-panel',
        sizes[size],
        className,
      )}
      style={{
        // A cut-out face sits on a quiet disc; an initial keeps its department colour.
        backgroundColor: photo
          ? 'var(--color-panel-raised)'
          : person.department
            ? departmentColor(person.department)
            : 'var(--color-haze)',
        viewTransitionName: travels ? 'person' : undefined,
      }}
    >
      {photo ? <Portrait src={photo} /> : initialOf(name(person))}
    </span>
  )
}

/** A face filling its circle; the circle's colour shows until it loads. */
export function Portrait({ src }: { src: string }) {
  return <img src={src} alt="" width={256} height={256} decoding="async" className="size-full object-cover" />
}

/** Marks the pressed avatar, so the page change carries it across. */
export function carryAvatar(from: HTMLElement) {
  const avatar = from.matches('[data-avatar]') ? from : from.querySelector<HTMLElement>('[data-avatar]')
  if (!avatar) return
  avatar.style.viewTransitionName = 'person'
  avatar.dataset.carried = ''
}
