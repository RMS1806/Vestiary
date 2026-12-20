import type { ButtonHTMLAttributes } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'inverse'
}

const base =
  'inline-flex items-center justify-center whitespace-nowrap border-2 px-7 py-3 ' +
  'text-[13px] font-semibold uppercase tracking-[0.12em] ' +
  'transition-[background-color,color,border-color] duration-150 ' +
  'disabled:opacity-40 disabled:pointer-events-none'

const variants = {
  primary: 'border-oxblood bg-oxblood text-parchment hover:bg-transparent hover:text-oxblood',
  secondary: 'border-ink text-ink hover:border-oxblood hover:text-oxblood',
  // For use on an oxblood background (hero sections) — a plain "secondary" would
  // hover to oxblood-on-oxblood and vanish, so this gets its own color set.
  inverse: 'border-parchment text-parchment hover:border-camel hover:text-camel',
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...props} />
}
