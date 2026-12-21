import { useState } from 'react'
import { api, type WardrobeItem } from '../lib/api'

const SWAP_CATEGORIES: { value: WardrobeItem['category']; label: string }[] = [
  { value: 'TOP', label: 'Swap top' },
  { value: 'BOTTOM', label: 'Swap bottom' },
  { value: 'SHOES', label: 'Swap shoes' },
]

/** Lets the user replace one garment in an already-generated outfit without regenerating all 3 options. */
export function SwapSlotPicker({
  disabled,
  onSwap,
}: {
  disabled: boolean
  onSwap: (itemId: string) => void
}) {
  const [openCategory, setOpenCategory] = useState<WardrobeItem['category'] | null>(null)
  const [options, setOptions] = useState<Partial<Record<WardrobeItem['category'], WardrobeItem[]>>>({})
  const [loading, setLoading] = useState(false)

  async function toggle(category: WardrobeItem['category']) {
    if (openCategory === category) {
      setOpenCategory(null)
      return
    }
    setOpenCategory(category)
    if (!options[category]) {
      setLoading(true)
      try {
        const items = await api.listWardrobeItems(category)
        setOptions((prev) => ({ ...prev, [category]: items }))
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        {SWAP_CATEGORIES.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => toggle(value)}
            disabled={disabled}
            className={`border-2 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors duration-150 disabled:opacity-40 ${
              openCategory === value
                ? 'border-oxblood bg-oxblood text-parchment'
                : 'border-ink text-ink hover:border-oxblood hover:text-oxblood'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {openCategory && (
        <div className="mt-3 flex gap-2 overflow-x-auto border-2 border-ink p-3">
          {loading ? (
            <p className="py-2 text-[12px] font-semibold text-ink-soft">Loading…</p>
          ) : options[openCategory]?.length ? (
            options[openCategory]!.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onSwap(item.id)
                  setOpenCategory(null)
                }}
                disabled={disabled}
                title={item.title}
                className="h-16 w-16 shrink-0 overflow-hidden border-2 border-ink transition-colors duration-150 hover:border-oxblood disabled:opacity-40"
              >
                <img src={item.blobUrl} alt={item.title} className="h-full w-full object-cover" />
              </button>
            ))
          ) : (
            <p className="py-2 text-[12px] font-semibold text-ink-soft">No items in this category yet.</p>
          )}
        </div>
      )}
    </div>
  )
}
