import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button } from './Button'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export interface UploadGuidanceModalProps {
  open: boolean
  title: string
  tips: string[]
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Shown right before the file picker opens, for both wardrobe items and the
 * person photo. Clothsy's try-on rejects photos it can't cleanly isolate a
 * garment or body from — a busy background being the single most common
 * cause we've seen — so this catches that before the user spends an upload
 * (and a generation cycle) finding out the hard way.
 */
export function UploadGuidanceModal({ open, title, tips, onConfirm, onCancel }: UploadGuidanceModalProps) {
  const reduceMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onCancel}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-guidance-title"
            className="w-full max-w-sm border-2 border-ink bg-parchment p-7"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="upload-guidance-title" className="font-display text-[28px] italic leading-none text-ink">
              {title}
            </h2>
            <ul className="mt-5 space-y-2.5">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-2.5 text-[14px] leading-snug text-ink-soft">
                  <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-camel" />
                  {tip}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex gap-3">
              <Button onClick={onConfirm} className="flex-1">
                Choose photo
              </Button>
              <Button variant="secondary" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
