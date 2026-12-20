import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft transition-colors duration-150 hover:text-oxblood"
    >
      <span className="transition-transform duration-150 group-hover:-translate-x-0.5">←</span>
      {children}
    </Link>
  )
}
