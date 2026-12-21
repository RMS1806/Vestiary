import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '../components/Button'
import { BackLink } from '../components/BackLink'
import { useSimulatedProgress } from '../lib/useSimulatedProgress'
import { api, ApiError, type ChatDetail } from '../lib/api'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function ChatDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [chat, setChat] = useState<ChatDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [savingFavorite, setSavingFavorite] = useState(false)
  const [favoriteSaved, setFavoriteSaved] = useState(false)
  const consideringProgress = useSimulatedProgress(sending, 3, 95)

  async function load() {
    try {
      setChat(await api.getChat(id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function send() {
    const content = draft.trim()
    if (!content || sending) return
    setDraft('')
    setSending(true)
    setError('')
    try {
      const { userMessage, assistantMessage, ready } = await api.postMessage(id, content)
      setChat((prev) =>
        prev
          ? {
              ...prev,
              readyForOptions: prev.readyForOptions || ready,
              messages: [...prev.messages, userMessage, assistantMessage],
            }
          : prev
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setSending(false)
    }
  }

  async function handleSaveFavorite(candidateId: string) {
    setSavingFavorite(true)
    setError('')
    try {
      await api.saveFavorite(candidateId)
      setFavoriteSaved(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setSavingFavorite(false)
    }
  }

  async function handleRethink() {
    setResetting(true)
    setError('')
    try {
      await api.resetOutfit(id)
      navigate(`/chats/${id}/generate`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
      setResetting(false)
    }
  }

  if (loading) {
    return <p className="px-6 py-8 md:px-14 md:py-14 text-[14px] font-semibold text-ink-soft">Loading…</p>
  }

  if (!chat) {
    return (
      <div className="px-6 py-8 md:px-14 md:py-14">
        <BackLink to="/chats">Chats</BackLink>
        <p className="mt-5 text-[15px] font-semibold text-oxblood">{error || 'Chat not found.'}</p>
      </div>
    )
  }

  const locked = chat.readyForOptions || chat.status === 'COMPLETED'
  const appliedCandidate = chat.candidates.find((c) => c.id === chat.appliedCandidateId) ?? null

  return (
    <div className="flex min-h-dvh flex-col px-6 py-8 md:px-14 md:py-14">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-0">
        <div>
          <BackLink to="/chats">Chats</BackLink>
          <h1 className="mt-2 font-display text-[28px] italic leading-none text-ink md:text-[40px]">
            {chat.title ?? 'Untitled occasion'}
          </h1>
        </div>
        {!appliedCandidate && (
          <Button onClick={() => navigate(`/chats/${id}/generate`)} className="self-start md:self-auto">
            Generate options
          </Button>
        )}
      </div>

      <div className="mt-12 flex max-w-2xl flex-1 flex-col gap-8">
        {chat.messages.length === 0 && (
          <p className="text-[15px] font-semibold text-ink-soft">
            Describe the occasion below and the stylist will take it from here.
          </p>
        )}
        <AnimatePresence initial={false}>
          {chat.messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, x: message.role === 'USER' ? 8 : -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className={`border-l-4 pl-5 ${
                message.role === 'USER' ? 'border-oxblood' : 'border-ink'
              }`}
            >
              <p
                className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${
                  message.role === 'USER' ? 'text-oxblood' : 'text-ink-soft'
                }`}
              >
                {message.role === 'USER' ? 'You' : 'Vestiary'}
              </p>
              <p className="mt-2 text-[17px] leading-relaxed text-ink">{message.content}</p>
            </motion.div>
          ))}
        </AnimatePresence>
        {sending && (
          <p className="border-l-4 border-ink pl-5 text-[14px] font-semibold text-ink-soft">
            Considering… {consideringProgress}%
          </p>
        )}
      </div>

      <div className="mt-12 max-w-2xl">
        {error && <p className="mb-3 text-[13px] font-semibold text-oxblood">{error}</p>}

        {appliedCandidate ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-camel-dim">
              Applied · {appliedCandidate.itemIds?.length ?? 0} garments chained
            </p>
            <div className="group relative mt-3 aspect-[3/4] w-full max-w-[320px] overflow-hidden border-2 border-ink bg-parchment-dim">
              {appliedCandidate.renderedUrl && (
                <img
                  src={appliedCandidate.renderedUrl}
                  alt="Your applied outfit"
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-oxblood/0 opacity-0 transition-all duration-200 group-hover:bg-oxblood/70 group-hover:opacity-100">
                <button
                  onClick={handleRethink}
                  disabled={resetting}
                  className="border-2 border-parchment px-5 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-parchment transition-colors duration-150 hover:border-camel hover:text-camel disabled:opacity-50"
                >
                  {resetting ? 'One moment…' : 'Rethink options'}
                </button>
              </div>
            </div>
            {appliedCandidate.reasoning && (
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
                {appliedCandidate.reasoning}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-5">
              <button
                onClick={handleRethink}
                disabled={resetting}
                className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-oxblood disabled:opacity-50"
              >
                {resetting ? 'One moment…' : 'Rethink options →'}
              </button>
              <button
                onClick={() => handleSaveFavorite(appliedCandidate.id)}
                disabled={savingFavorite || favoriteSaved}
                className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-camel disabled:opacity-50"
              >
                {favoriteSaved ? '✓ Saved to lookbook' : savingFavorite ? 'Saving…' : 'Save to favorites'}
              </button>
            </div>
          </motion.div>
        ) : locked ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="border-l-4 border-ink pl-5"
          >
            <p className="text-[15px] font-semibold text-ink">
              The occasion's settled — press Generate Options above to see your picks.
            </p>
          </motion.div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              send()
            }}
            className="flex items-end gap-5 border-b-2 border-ink pb-3"
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Describe your next occasion"
              className="flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-soft/60"
            />
            <button
              type="submit"
              disabled={sending}
              className="shrink-0 text-[12px] font-semibold uppercase tracking-[0.1em] text-oxblood transition-opacity duration-150 hover:opacity-70 disabled:opacity-40"
            >
              {sending ? 'Sending…' : 'Send →'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
