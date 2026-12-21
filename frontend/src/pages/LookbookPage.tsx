import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { api, ApiError, type FavoriteOutfit } from '../lib/api'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function LookbookPage() {
  const [favorites, setFavorites] = useState<FavoriteOutfit[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setFavorites(await api.listFavorites())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleDelete(id: string) {
    if (confirmingId !== id) {
      setConfirmingId(id)
      return
    }
    setConfirmingId(null)
    setError('')
    const previous = favorites
    setFavorites((prev) => prev.filter((favorite) => favorite.id !== id))
    try {
      await api.deleteFavorite(id)
    } catch (err) {
      setFavorites(previous)
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  return (
    <div className="px-6 py-8 md:px-14 md:py-14">
      <h1 className="font-display text-[36px] italic leading-none text-ink md:text-[56px]">Lookbook</h1>
      <p className="mt-3 max-w-md text-[15px] font-semibold text-ink-soft">
        Outfits you've kept — a capsule rotation separate from any one chat.
      </p>

      {error && <p className="mt-5 text-[13px] font-semibold text-oxblood">{error}</p>}

      {loading ? (
        <p className="mt-10 text-[14px] font-semibold text-ink-soft">Loading…</p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          <AnimatePresence>
            {favorites.map((favorite, index) => (
              <motion.div
                key={favorite.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.25, ease: EASE_OUT, delay: index * 0.03 }}
                className="border-2 border-ink"
              >
                <div className="aspect-[3/4] overflow-hidden border-b-2 border-ink bg-parchment-dim">
                  <img
                    src={favorite.renderedUrl}
                    alt="A saved outfit"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  {favorite.reasoning && (
                    <p className="text-[13px] leading-relaxed text-ink-soft">{favorite.reasoning}</p>
                  )}
                  {confirmingId === favorite.id ? (
                    <div className="mt-3 flex items-center gap-3">
                      <button
                        onClick={() => handleDelete(favorite.id)}
                        className="text-[12px] font-semibold uppercase tracking-[0.1em] text-oxblood"
                      >
                        Confirm?
                      </button>
                      <button
                        onClick={() => setConfirmingId(null)}
                        className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft hover:text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleDelete(favorite.id)}
                      className="mt-3 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-oxblood"
                    >
                      × Remove
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {favorites.length === 0 && (
            <p className="col-span-4 py-10 text-[14px] font-semibold text-ink-soft">
              Nothing saved yet — apply an outfit in a chat and save it here.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
