import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Button } from '../components/Button'
import { BackLink } from '../components/BackLink'
import { ProgressOverlay } from '../components/ProgressOverlay'
import { StylistReasoning } from '../components/StylistReasoning'
import { SwapSlotPicker } from '../components/SwapSlotPicker'
import { useSimulatedProgress } from '../lib/useSimulatedProgress'
import { api, ApiError, type OutfitCandidate, type PersonPhoto } from '../lib/api'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

// What the stylist is actually doing during generateOptions (reading the
// wardrobe, then weighing the same criteria the prompt asks it to), shown
// as the wait progresses instead of one static label for the whole call.
const STYLIST_THINKING_STEPS = [
  { at: 0, label: 'Reading your wardrobe' },
  { at: 25, label: 'Checking today\u2019s occasion' },
  { at: 50, label: 'Balancing color and formality' },
  { at: 75, label: 'Finalizing 3 looks' },
] as const

function stylistThinkingLabel(percent: number): string {
  let label: string = STYLIST_THINKING_STEPS[0].label
  for (const step of STYLIST_THINKING_STEPS) {
    if (percent >= step.at) label = step.label
  }
  return label
}

export function OutfitGeneratorPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState<PersonPhoto[]>([])
  const [photoId, setPhotoId] = useState<string | null>(null)
  const [candidates, setCandidates] = useState<OutfitCandidate[]>([])
  const [active, setActive] = useState(0)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [applying, setApplying] = useState(false)
  const [appliedCandidateId, setAppliedCandidateId] = useState<string | null>(null)
  const [swapping, setSwapping] = useState(false)

  const generatingProgress = useSimulatedProgress(working && candidates.length === 0, 20, 93)
  const renderingProgress = useSimulatedProgress(working && candidates.length > 0, 12, 92)
  const swapProgress = useSimulatedProgress(swapping, 12, 92)

  useEffect(() => {
    ;(async () => {
      try {
        const [photoList, chat] = await Promise.all([api.listPersonPhotos(), api.getChat(id)])
        setPhotos(photoList)
        setPhotoId(chat.personPhotoId ?? photoList[0]?.id ?? null)
        if (chat.candidates.length > 0) setCandidates(chat.candidates)
        setAppliedCandidateId(chat.appliedCandidateId)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
      }
    })()
  }, [id])

  async function handleGenerate() {
    if (!photoId) {
      setError('Add a person photo in Wardrobe > Photos first.')
      return
    }
    setWorking(true)
    setError('')
    try {
      const result = await api.generateOptions(id, photoId)
      setCandidates(result)
      setActive(0)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setWorking(false)
    }
  }

  async function handleSwap(itemId: string) {
    const candidate = candidates[active]
    if (!candidate) return
    setSwapping(true)
    setError('')
    try {
      const updated = await api.swapCandidateItem(candidate.id, itemId)
      setCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setSwapping(false)
    }
  }

  async function selectCandidate(index: number) {
    setActive(index)
    const candidate = candidates[index]
    if (candidate.status === 'RENDERED' || working || applying || swapping) return
    setWorking(true)
    setError('')
    try {
      const rendered = await api.renderCandidate(candidate.id)
      setCandidates((prev) => prev.map((c) => (c.id === rendered.id ? rendered : c)))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setWorking(false)
    }
  }

  async function handleApply() {
    const candidate = candidates[active]
    if (!candidate) return
    setApplying(true)
    setError('')
    try {
      await api.applyCandidate(id, candidate.id)
      navigate(`/chats/${id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
      setApplying(false)
    }
  }

  return (
    <div className="px-6 py-8 md:px-14 md:py-14">
      <BackLink to={`/chats/${id}`}>Back to chat</BackLink>
      <h1 className="mt-3 font-display text-[28px] italic leading-none text-ink md:text-[40px]">
        Choose a photo to render on
      </h1>

      {error && <p className="mt-5 text-[13px] font-semibold text-oxblood">{error}</p>}

      <div className="mt-7 flex flex-wrap items-center gap-2">
        {photos.map((photo) => (
          <button
            key={photo.id}
            onClick={() => setPhotoId(photo.id)}
            className={`border-2 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] transition-colors duration-150 ${
              photoId === photo.id
                ? 'border-oxblood bg-oxblood text-parchment'
                : 'border-ink text-ink hover:border-oxblood hover:text-oxblood'
            }`}
          >
            {photo.id.slice(-4)}
          </button>
        ))}
        {photos.length === 0 && (
          <p className="text-[14px] font-semibold text-ink-soft">
            No photos yet — add one in Wardrobe &gt; Photos.
          </p>
        )}
        {candidates.length === 0 && (
          <Button onClick={handleGenerate} disabled={working}>
            {working ? 'Generating…' : 'Generate options'}
          </Button>
        )}
      </div>

      {working && candidates.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="relative mt-12 aspect-[3/4] max-w-[320px] overflow-hidden border-2 border-ink bg-parchment-dim"
        >
          <ProgressOverlay percent={generatingProgress} label={stylistThinkingLabel(generatingProgress)} />
        </motion.div>
      )}

      {candidates.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
        >
          <div className="mt-12 flex gap-3">
            {candidates.map((candidate, index) => (
              <button
                key={candidate.id}
                onClick={() => selectCandidate(index)}
                className={`flex h-14 w-14 items-center justify-center font-display text-[26px] italic transition-colors duration-150 ${
                  active === index
                    ? 'bg-oxblood text-parchment'
                    : 'border-2 border-ink text-ink hover:border-oxblood hover:text-oxblood'
                }`}
              >
                {String(index + 1).padStart(2, '0')}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-[1fr_1.2fr] md:gap-14">
            <motion.div
              key={active}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="relative aspect-[3/4] overflow-hidden border-2 border-ink bg-parchment-dim"
            >
              {candidates[active]?.renderedUrl && !swapping ? (
                <img
                  src={candidates[active].renderedUrl}
                  alt={`Option ${active + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : swapping ? (
                <ProgressOverlay percent={swapProgress} label="Updating your outfit" />
              ) : working ? (
                <ProgressOverlay percent={renderingProgress} label="Rendering your outfit" />
              ) : null}
            </motion.div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-camel-dim">
                Option {String(active + 1).padStart(2, '0')} ·{' '}
                {candidates[active]?.status === 'RENDERED'
                  ? 'Rendered'
                  : candidates[active]?.status === 'FAILED'
                    ? 'Render failed — try again'
                    : 'Not yet rendered'}
                {appliedCandidateId === candidates[active]?.id && ' · Applied'}
              </p>
              <p className="mt-2 text-[22px] font-semibold text-ink">
                {candidates[active]?.itemIds?.length ?? 0} garments chained
              </p>
              {(() => {
                const reasoning = candidates[active]?.reasoning
                const candidateId = candidates[active]?.id
                return (
                  reasoning &&
                  candidateId && (
                    <StylistReasoning key={candidateId} text={reasoning} revealKey={candidateId} />
                  )
                )
              })()}

              <SwapSlotPicker disabled={working || applying || swapping} onSwap={handleSwap} />

              {appliedCandidateId === candidates[active]?.id ? (
                <Button className="mt-8" variant="secondary" disabled>
                  ✓ Applied
                </Button>
              ) : (
                <Button className="mt-8" onClick={handleApply} disabled={working || applying || swapping}>
                  {applying ? 'Applying…' : 'Apply this outfit'}
                </Button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
