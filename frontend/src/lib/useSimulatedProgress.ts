import { useEffect, useRef, useState } from 'react'

/**
 * For waits with no real progress signal (an LLM call, a chained Clothsy
 * render) — climbs quickly at first, then decelerates and holds just under
 * `cap`, so it never lies about being finished. The caller snaps its own UI
 * to 100% once the real response lands; this hook only covers the honest
 * "still working" portion.
 */
export function useSimulatedProgress(active: boolean, timeConstantSeconds = 6, cap = 92): number {
  const [progress, setProgress] = useState(0)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (!active) {
      setProgress(0)
      startRef.current = null
      return
    }
    startRef.current = Date.now()
    let frame: number
    const tick = () => {
      const elapsedSeconds = (Date.now() - (startRef.current ?? Date.now())) / 1000
      const value = cap * (1 - Math.exp(-elapsedSeconds / timeConstantSeconds))
      setProgress(Math.min(value, cap))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, timeConstantSeconds, cap])

  return Math.round(progress)
}
