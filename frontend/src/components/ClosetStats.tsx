import type { WardrobeItem } from '../lib/api'

const CATEGORY_LABELS: Record<WardrobeItem['category'], string> = {
  TOP: 'tops',
  BOTTOM: 'bottoms',
  SHOES: 'shoes',
}

const CATEGORY_ORDER: WardrobeItem['category'][] = ['TOP', 'BOTTOM', 'SHOES']

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

/**
 * Pure counting over the closet already loaded on this page — no LLM call,
 * so it's free to show on every visit. This is the "capsule wardrobe"
 * half of the track: what the closet can already do, without asking.
 */
export function ClosetStats({ items }: { items: WardrobeItem[] }) {
  const counts = {
    TOP: items.filter((item) => item.category === 'TOP').length,
    BOTTOM: items.filter((item) => item.category === 'BOTTOM').length,
    SHOES: items.filter((item) => item.category === 'SHOES').length,
  }
  const outfitCount = counts.TOP * counts.BOTTOM * counts.SHOES
  const empty = CATEGORY_ORDER.filter((category) => counts[category] === 0)
  const min = Math.min(counts.TOP, counts.BOTTOM, counts.SHOES)
  const max = Math.max(counts.TOP, counts.BOTTOM, counts.SHOES)
  const bottleneck = CATEGORY_ORDER.find((category) => counts[category] === min)

  let note: string
  if (empty.length === 3) {
    note = 'Add your first items to see how many outfits you can build.'
  } else if (empty.length > 0) {
    note = `Add ${empty.map((category) => CATEGORY_LABELS[category]).join(' and ')} to start combining outfits.`
  } else if (min < max && bottleneck) {
    note = `${capitalize(CATEGORY_LABELS[bottleneck])} are your bottleneck — add more to unlock outfits.`
  } else {
    note = 'Evenly stocked across every category.'
  }

  return (
    <div className="mt-8 flex flex-wrap gap-4">
      <div className="border-2 border-ink px-6 py-5">
        <p className="font-display text-[40px] italic leading-none text-oxblood">{outfitCount}</p>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
          {outfitCount === 1 ? 'outfit possible' : 'outfits possible'}
        </p>
      </div>
      <div className="flex min-w-[220px] flex-1 flex-col justify-center border-2 border-ink px-6 py-5">
        <p className="text-[15px] font-semibold leading-snug text-ink">{note}</p>
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
          Tops {counts.TOP} · Bottoms {counts.BOTTOM} · Shoes {counts.SHOES}
        </p>
      </div>
    </div>
  )
}
