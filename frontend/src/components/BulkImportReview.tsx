import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from './Button'
import type { DetectedBatchItem } from '../lib/api'

const EASE_OUT = [0.23, 1, 0.32, 1] as const
const CATEGORIES: DetectedBatchItem['category'][] = ['TOP', 'BOTTOM', 'SHOES']

export interface ReviewItem extends DetectedBatchItem {
  included: boolean
}

export interface BulkImportReviewProps {
  items: ReviewItem[]
  saving: boolean
  onChange: (items: ReviewItem[]) => void
  onSave: () => void
  onCancel: () => void
}

/**
 * Detection won't always be perfect — a pillow mistaken for a garment, a
 * shirt tagged as the wrong category — so nothing from a bulk photo is
 * saved to the wardrobe until the user confirms it here: uncheck anything
 * that isn't really clothing, fix a wrong category, then save the rest in
 * one go.
 */
export function BulkImportReview({ items, saving, onChange, onSave, onCancel }: BulkImportReviewProps) {
  const reduceMotion = useReducedMotion()
  const includedCount = items.filter((i) => i.included).length

  function patch(index: number, change: Partial<ReviewItem>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...change } : item)))
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 overflow-y-auto bg-parchment"
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
    >
      <div className="mx-auto max-w-5xl px-6 py-8 md:px-14 md:py-14">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-0">
          <div>
            <h1 className="font-display text-[36px] italic leading-none text-ink md:text-[48px]">
              Found {items.length} item{items.length === 1 ? '' : 's'}
            </h1>
            <p className="mt-3 text-[14px] text-ink-soft">
              Uncheck anything that isn't clothing, and fix a category if it's wrong.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={onSave} disabled={saving || includedCount === 0}>
              {saving ? 'Saving…' : `Save ${includedCount} item${includedCount === 1 ? '' : 's'}`}
            </Button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {items.map((item, index) => (
            <div
              key={item.previewUrl}
              className={`border-2 transition-opacity duration-150 ${
                item.included ? 'border-ink' : 'border-ink-soft opacity-40'
              }`}
            >
              <div className="relative aspect-square overflow-hidden border-b-2 border-ink bg-parchment-dim">
                <img src={item.previewUrl} alt={item.title} className="h-full w-full object-cover" />
                <label className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center border-2 border-ink bg-parchment">
                  <input
                    type="checkbox"
                    checked={item.included}
                    onChange={(e) => patch(index, { included: e.target.checked })}
                    className="h-3.5 w-3.5 accent-oxblood"
                  />
                </label>
              </div>
              <div className="p-3">
                <input
                  value={item.title}
                  onChange={(e) => patch(index, { title: e.target.value })}
                  disabled={!item.included}
                  className="w-full border-0 border-b border-hairline bg-transparent p-0 pb-1 text-[14px] font-semibold text-ink focus:border-oxblood focus:outline-none disabled:text-ink-soft"
                />
                <select
                  value={item.category}
                  onChange={(e) => patch(index, { category: e.target.value as DetectedBatchItem['category'] })}
                  disabled={!item.included}
                  className="mt-2 w-full border-0 bg-transparent p-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-camel-dim focus:outline-none disabled:text-ink-soft"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>

        {items.length === 0 && (
          <p className="mt-10 text-[14px] font-semibold text-ink-soft">
            Nothing was detected in that photo — try again with items spread out and clearly visible.
          </p>
        )}
      </div>
    </motion.div>
  )
}
