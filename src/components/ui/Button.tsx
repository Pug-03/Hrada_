import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'

import { cn } from '@/lib/cn'

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'bg-signal text-on-signal hover:bg-signal/88 border-transparent',
  accent: 'bg-lime text-on-lime hover:brightness-105 border-transparent',
  secondary: 'bg-panel-raised text-text border-transparent hover:bg-line',
  ghost: 'bg-transparent text-haze border-transparent hover:bg-panel-raised hover:text-text',
  danger: 'bg-transparent text-critical border-critical/40 hover:bg-critical/10',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

/**
 * §3.3 / §6 — the label says what will happen and stays identical through the
 * flow. No arrow is appended: an arrow on every button says nothing.
 */
export function Button({ variant = 'secondary', icon, className, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      className={cn(
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 py-2 text-small font-semibold',
        'pointer-coarse:min-h-11 pointer-coarse:min-w-11',
        'transition-[background-color,transform,opacity] duration-150 active:translate-y-px',
        'disabled:cursor-not-allowed disabled:opacity-40',
        variants[variant],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}
