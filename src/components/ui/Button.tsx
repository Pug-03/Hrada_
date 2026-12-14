import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variants: Record<Variant, string> = {
  primary: 'border-text bg-signal text-on-signal hover:opacity-90',
  secondary: 'border-text bg-panel-raised text-text hover:bg-line',
  ghost: 'bg-transparent text-sky hover:bg-panel-raised',
  danger: 'bg-transparent text-critical hover:bg-critical/10',
}

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-transparent px-5 py-2 text-small leading-tight font-semibold transition-[background-color,opacity,scale] duration-150 active:scale-[0.97]'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
  ref?: Ref<HTMLButtonElement>
}

/** The label says what will happen and stays the same through the flow. */
export function Button({ variant = 'secondary', icon, className, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      className={cn(base, 'disabled:cursor-not-allowed disabled:opacity-40', variants[variant], className)}
    >
      {icon}
      {children}
    </button>
  )
}

/** Looks like a button, goes somewhere, and is a link to the browser and to a screen reader. */
export function ButtonLink({ variant = 'secondary', className, ...rest }: LinkProps & { variant?: Variant }) {
  return <Link {...rest} className={cn(base, variants[variant], className)} />
}
