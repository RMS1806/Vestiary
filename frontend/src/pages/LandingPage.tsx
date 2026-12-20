import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import { Button } from '../components/Button'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const WORDMARK = 'VESTIARY'

export function LandingPage() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [vSettled, setVSettled] = useState(false)

  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const springX = useSpring(mx, { stiffness: 35, damping: 20, mass: 1 })
  const springY = useSpring(my, { stiffness: 35, damping: 20, mass: 1 })
  const vx = useTransform(springX, (v) => v * 32)
  const vy = useTransform(springY, (v) => v * 32)

  useEffect(() => {
    if (reduceMotion) return
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    if (!mq.matches) return
    function handleMove(event: MouseEvent) {
      mx.set(event.clientX / window.innerWidth - 0.5)
      my.set(event.clientY / window.innerHeight - 0.5)
    }
    window.addEventListener('mousemove', handleMove)
    return () => window.removeEventListener('mousemove', handleMove)
  }, [reduceMotion, mx, my])

  return (
    <main className="relative flex min-h-dvh flex-col justify-between overflow-hidden bg-oxblood px-10 py-12 md:px-20 md:py-16">
      <motion.span
        aria-hidden="true"
        style={{ x: reduceMotion ? 0 : vx, y: reduceMotion ? 0 : vy }}
        className="font-display pointer-events-none absolute -right-16 -top-24 select-none text-[560px] italic leading-none text-parchment/[0.06] md:text-[720px]"
        initial={reduceMotion ? false : { opacity: 0, scale: 1.14 }}
        animate={
          vSettled && !reduceMotion
            ? { opacity: 1, scale: [1, 1.018, 1] }
            : { opacity: 1, scale: 1 }
        }
        transition={
          vSettled && !reduceMotion
            ? { duration: 7, ease: 'easeInOut', repeat: Infinity }
            : { duration: 1.1, ease: EASE_OUT }
        }
        onAnimationComplete={() => setVSettled(true)}
      >
        V
      </motion.span>

      <p className="relative z-10 mt-6 flex text-[20px] font-semibold uppercase tracking-[0.16em] text-camel">
        {WORDMARK.split('').map((letter, index) => (
          <motion.span
            key={index}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.03 * index }}
          >
            {letter}
          </motion.span>
        ))}
      </p>

      <div className="relative z-10 max-w-3xl">
        <div className="overflow-hidden">
          <motion.h1
            initial={reduceMotion ? false : { y: '100%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.85, ease: EASE_OUT, delay: 0.3 }}
            className="font-display text-[56px] italic leading-[1.02] text-parchment md:text-[92px]"
          >
            An AI stylist for the wardrobe you already own
          </motion.h1>
        </div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.95 }}
        >
          <Button variant="inverse" onClick={() => navigate('/login')} className="mt-10">
            Enter your wardrobe
          </Button>
        </motion.div>
      </div>

      <div aria-hidden="true" />
    </main>
  )
}
