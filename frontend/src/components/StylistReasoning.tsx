import { useEffect, useState } from 'react'
import { useReducedMotion } from 'motion/react'

const CRITERIA = ['Color', 'Formality', 'Season'] as const

/**
 * Types out the stylist's reasoning like it's being explained live, and
 * lights up the criteria it weighed as the text reveals. `revealKey`
 * restarts the reveal (pass the candidate id) so re-selecting a tab replays it.
 */
export function StylistReasoning({ text, revealKey }: { text: string; revealKey: string }) {
  const reduceMotion = useReducedMotion()
  const [shown, setShown] = useState(reduceMotion ? text.length : 0)

  useEffect(() => {
    if (reduceMotion) {
      setShown(text.length)
      return
    }
    setShown(0)
    let count = 0
    const id = setInterval(() => {
      count += 2
      setShown(Math.min(count, text.length))
      if (count >= text.length) clearInterval(id)
    }, 24)
    return () => clearInterval(id)
  }, [revealKey, text, reduceMotion])

  const fraction = text.length === 0 ? 1 : shown / text.length

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-oxblood">
          Why this outfit
        </span>
        <div className="flex gap-1.5">
          {CRITERIA.map((label, index) => (
            <span
              key={label}
              className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors duration-300 ${
                fraction >= (index + 1) / CRITERIA.length
                  ? 'border-oxblood bg-oxblood text-parchment'
                  : 'border-ink-soft/40 text-ink-soft/50'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-2 min-h-[4.5em] text-[16px] leading-relaxed text-ink-soft">
        {text.slice(0, shown)}
        {shown < text.length && <span className="animate-pulse">|</span>}
      </p>
    </div>
  )
}
