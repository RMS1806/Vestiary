import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '../components/Button'
import { ClosetStats } from '../components/ClosetStats'
import { ProgressOverlay } from '../components/ProgressOverlay'
import { UploadGuidanceModal } from '../components/UploadGuidanceModal'
import { BulkImportReview, type ReviewItem } from '../components/BulkImportReview'
import { useSimulatedProgress } from '../lib/useSimulatedProgress'
import { useUploadQueue } from '../lib/uploadQueue'
import { api, ApiError, type WardrobeItem } from '../lib/api'

const GARMENT_TIPS = [
  'Lay it flat or hang it against a plain, solid-colored background.',
  'Good, even lighting — avoid harsh shadows or glare.',
  'Show the whole item, not folded or bunched up.',
]

const BULK_TIPS = [
  'Lay everything out flat, spaced apart — nothing overlapping or folded over another item.',
  'One clear, even-lit photo of the whole spread (a bed or floor works well).',
  "You'll get a chance to review and remove anything misdetected before it's saved.",
]

type Category = 'Tops' | 'Bottoms' | 'Shoes' | 'Photos'

const categoryMap: Record<Exclude<Category, 'Photos'>, WardrobeItem['category']> = {
  Tops: 'TOP',
  Bottoms: 'BOTTOM',
  Shoes: 'SHOES',
}

const tabs: Category[] = ['Tops', 'Bottoms', 'Shoes', 'Photos']
const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** Items sharing the wardrobe's single latest lastWornAt were stamped by the same apply — the outfit just worn. */
function recentlyWornIds(items: WardrobeItem[]): Set<string> {
  const timestamps = items
    .map((item) => (item.lastWornAt ? new Date(item.lastWornAt).getTime() : null))
    .filter((t): t is number => t != null)
  if (timestamps.length === 0) return new Set()
  const mostRecent = Math.max(...timestamps)
  return new Set(
    items
      .filter((item) => item.lastWornAt && new Date(item.lastWornAt).getTime() === mostRecent)
      .map((item) => item.id)
  )
}

export function WardrobePage() {
  const [tab, setTab] = useState<Category>('Tops')
  const [items, setItems] = useState<WardrobeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [guidanceOpen, setGuidanceOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { uploads, wardrobeVersion, startWardrobeUpload } = useUploadQueue()

  const [bulkGuidanceOpen, setBulkGuidanceOpen] = useState(false)
  const [bulkPhase, setBulkPhase] = useState<'idle' | 'detecting' | 'reviewing'>('idle')
  const [bulkPreviewUrl, setBulkPreviewUrl] = useState('')
  const [bulkProgress, setBulkProgress] = useState(0)
  const [bulkError, setBulkError] = useState('')
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([])
  const [bulkSaving, setBulkSaving] = useState(false)
  const bulkFileInputRef = useRef<HTMLInputElement>(null)
  const detectingProgress = useSimulatedProgress(bulkPhase === 'detecting' && bulkProgress >= 100, 6)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setItems(await api.listWardrobeItems())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardrobeVersion])

  function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    startWardrobeUpload(file, tab)
  }

  async function handleBulkFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBulkPreviewUrl(URL.createObjectURL(file))
    setBulkProgress(0)
    setBulkError('')
    setBulkPhase('detecting')
    try {
      const detected = await api.detectWardrobeBatch(file, setBulkProgress)
      setReviewItems(detected.map((item) => ({ ...item, included: true })))
      setBulkPhase('reviewing')
    } catch (err) {
      setBulkError(err instanceof ApiError ? err.message : 'Could not reach the server.')
      setBulkPhase('idle')
    }
  }

  async function handleBulkSave() {
    setBulkSaving(true)
    try {
      await api.confirmWardrobeBatch(reviewItems.filter((item) => item.included))
      closeBulkImport()
      load()
    } catch (err) {
      setBulkError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setBulkSaving(false)
    }
  }

  function closeBulkImport() {
    if (bulkPreviewUrl) URL.revokeObjectURL(bulkPreviewUrl)
    setBulkPhase('idle')
    setBulkPreviewUrl('')
    setReviewItems([])
  }

  async function handleDelete(id: string) {
    setError('')
    try {
      await api.deleteWardrobeItem(id)
      setItems((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  const shownItems =
    tab === 'Photos' ? [] : items.filter((item) => item.category === categoryMap[tab])
  const pendingHere = uploads.filter((u) => u.kind === 'wardrobe-item' && u.startedOnTab === tab)
  const anyUploading = uploads.some((u) => u.kind === 'wardrobe-item')
  const wornIds = recentlyWornIds(items)

  return (
    <div className="px-6 py-8 md:px-14 md:py-14">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-0">
        <h1 className="font-display text-[36px] italic leading-none text-ink md:text-[56px]">Your wardrobe</h1>
        {tab !== 'Photos' && (
          <div className="flex gap-3 self-start md:self-auto">
            <Button variant="secondary" onClick={() => setBulkGuidanceOpen(true)}>
              + Bulk import
            </Button>
            <Button onClick={() => setGuidanceOpen(true)}>+ Add item</Button>
          </div>
        )}
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChosen} />
        <input ref={bulkFileInputRef} type="file" accept="image/*" hidden onChange={handleBulkFileChosen} />
      </div>

      <UploadGuidanceModal
        open={guidanceOpen}
        title="Before you upload"
        tips={GARMENT_TIPS}
        onConfirm={() => {
          setGuidanceOpen(false)
          fileInputRef.current?.click()
        }}
        onCancel={() => setGuidanceOpen(false)}
      />

      <UploadGuidanceModal
        open={bulkGuidanceOpen}
        title="Before you upload"
        tips={BULK_TIPS}
        onConfirm={() => {
          setBulkGuidanceOpen(false)
          bulkFileInputRef.current?.click()
        }}
        onCancel={() => setBulkGuidanceOpen(false)}
      />

      {bulkPhase === 'detecting' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-6">
          <div className="w-full max-w-sm border-2 border-ink bg-parchment">
            <div className="relative aspect-square overflow-hidden border-b-2 border-ink bg-parchment-dim">
              <img src={bulkPreviewUrl} alt="" className="h-full w-full object-cover" />
              <ProgressOverlay
                percent={bulkProgress < 100 ? bulkProgress : detectingProgress}
                label={bulkProgress < 100 ? 'Uploading' : 'Finding items in your photo'}
              />
            </div>
          </div>
        </div>
      )}

      {bulkPhase === 'reviewing' && (
        <BulkImportReview
          items={reviewItems}
          saving={bulkSaving}
          onChange={setReviewItems}
          onSave={handleBulkSave}
          onCancel={closeBulkImport}
        />
      )}

      {(error || bulkError) && (
        <p className="mt-5 text-[13px] font-semibold text-oxblood">{error || bulkError}</p>
      )}

      {!loading && <ClosetStats items={items} />}

      <div className="mt-10 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-2 px-5 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors duration-150 ${
              tab === t
                ? 'border-oxblood bg-oxblood text-parchment'
                : 'border-ink text-ink hover:border-oxblood hover:text-oxblood'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="mt-10 text-[14px] font-semibold text-ink-soft">Loading…</p>
      ) : tab === 'Photos' ? (
        <PhotosTab />
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {pendingHere.map((u) => (
            <PendingWardrobeTile key={u.id} previewUrl={u.previewUrl} phase={u.phase} progress={u.progress} error={u.error} />
          ))}
          <AnimatePresence>
            {shownItems.map((item, index) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.25, ease: EASE_OUT, delay: index * 0.03 }}
                className="border-2 border-ink"
              >
                <div className="aspect-square overflow-hidden border-b-2 border-ink bg-parchment-dim">
                  <img src={item.blobUrl} alt={item.title} className="h-full w-full object-cover" />
                </div>
                <div className="p-4">
                  <p className="text-[16px] font-semibold leading-tight text-ink">{item.title}</p>
                  <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-camel-dim">
                    {[item.color, item.pattern, item.formality].filter(Boolean).join(' · ') || '—'}
                  </p>
                  {item.renderFailureCount >= 2 && (
                    <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-oxblood">
                      Having trouble rendering — try a new photo
                    </p>
                  )}
                  {wornIds.has(item.id) && (
                    <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-camel-dim">
                      Recently worn
                    </p>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="mt-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-oxblood"
                  >
                    × Remove
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {shownItems.length === 0 && pendingHere.length === 0 && !anyUploading && (
            <p className="col-span-4 py-10 text-[14px] font-semibold text-ink-soft">
              No {tab.toLowerCase()} yet. Add one to get started.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function PendingWardrobeTile({
  previewUrl,
  phase,
  progress,
  error,
}: {
  previewUrl: string
  phase: 'uploading' | 'tagging'
  progress: number
  error: string | null
}) {
  const taggingProgress = useSimulatedProgress(phase === 'tagging', 4)
  const percent = phase === 'uploading' ? progress : taggingProgress
  const label = phase === 'uploading' ? 'Uploading' : 'Tagging your item'

  return (
    <div className="border-2 border-ink">
      <div className="relative aspect-square overflow-hidden border-b-2 border-ink bg-parchment-dim">
        <img src={previewUrl} alt="" className="h-full w-full object-cover" />
        {!error && <ProgressOverlay percent={percent} label={label} />}
      </div>
      <div className="p-4">
        <p className="text-[16px] font-semibold leading-tight text-ink-soft">
          {error ?? 'Adding to wardrobe…'}
        </p>
      </div>
    </div>
  )
}

const PHOTO_TIPS = [
  'Stand facing the camera, full body in frame.',
  'Plain background, arms relaxed slightly away from your sides.',
  'Good lighting, no busy patterns behind you.',
]

function PhotosTab() {
  const [photos, setPhotos] = useState<{ id: string; blobUrl: string }[]>([])
  const [error, setError] = useState('')
  const [guidanceOpen, setGuidanceOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { uploads, photoVersion, startPhotoUpload } = useUploadQueue()

  async function load() {
    try {
      setPhotos(await api.listPersonPhotos())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoVersion])

  function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    startPhotoUpload(file)
  }

  async function handleDelete(id: string) {
    setError('')
    try {
      await api.deletePersonPhoto(id)
      setPhotos((prev) => prev.filter((photo) => photo.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  const pendingPhotos = uploads.filter((u) => u.kind === 'person-photo')

  return (
    <div className="mt-10">
      {error && <p className="mb-5 text-[13px] font-semibold text-oxblood">{error}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {pendingPhotos.map((u) => (
          <div key={u.id} className="border-2 border-ink">
            <div className="relative aspect-[3/4] overflow-hidden border-b-2 border-ink">
              <img src={u.previewUrl} alt="" className="h-full w-full object-cover" />
              {!u.error && <ProgressOverlay percent={u.progress} label="Uploading" />}
            </div>
            {u.error && (
              <p className="p-3 text-[13px] font-semibold text-oxblood">{u.error}</p>
            )}
          </div>
        ))}
        <AnimatePresence>
          {photos.map((photo, index) => (
            <motion.div
              key={photo.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              className="border-2 border-ink"
            >
              <div className="aspect-[3/4] overflow-hidden border-b-2 border-ink">
                <img src={photo.blobUrl} alt="" className="h-full w-full object-cover" />
              </div>
              <button
                onClick={() => handleDelete(photo.id)}
                className="w-full py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-oxblood"
              >
                × Remove
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        <button
          onClick={() => setGuidanceOpen(true)}
          className="flex aspect-[3/4] flex-col items-center justify-center gap-2 border-2 border-dashed border-ink-soft text-ink-soft transition-colors duration-150 hover:border-oxblood hover:text-oxblood"
        >
          <span className="text-3xl leading-none">+</span>
          <span className="text-[12px] font-semibold uppercase tracking-[0.1em]">Add a photo</span>
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChosen} />
      </div>

      <UploadGuidanceModal
        open={guidanceOpen}
        title="Before you upload"
        tips={PHOTO_TIPS}
        onConfirm={() => {
          setGuidanceOpen(false)
          fileInputRef.current?.click()
        }}
        onCancel={() => setGuidanceOpen(false)}
      />
    </div>
  )
}
