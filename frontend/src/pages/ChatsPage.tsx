import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '../components/Button'
import { api, ApiError, type ChatSummary } from '../lib/api'

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'NOW'
  if (minutes < 60) return `${minutes}M AGO`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}H AGO`
  return `${Math.floor(hours / 24)}D AGO`
}

export function ChatsPage() {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const navigate = useNavigate()

  async function load() {
    setLoading(true)
    setError('')
    try {
      setChats(await api.listChats())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleNewChat() {
    setCreating(true)
    setError('')
    try {
      const chat = await api.startChat()
      navigate(`/chats/${chat.id}`)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
      setCreating(false)
    }
  }

  async function handleDelete(id: string) {
    if (confirmingId !== id) {
      setConfirmingId(id)
      return
    }
    setConfirmingId(null)
    setError('')
    const previous = chats
    setChats((prev) => prev.filter((chat) => chat.id !== id))
    try {
      await api.deleteChat(id)
    } catch (err) {
      setChats(previous)
      setError(err instanceof ApiError ? err.message : 'Could not reach the server.')
    }
  }

  return (
    <div className="px-6 py-8 md:px-14 md:py-14">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-0">
        <h1 className="font-display text-[36px] italic leading-none text-ink md:text-[56px]">Chats</h1>
        <Button onClick={handleNewChat} disabled={creating} className="self-start md:self-auto">
          {creating ? 'Starting…' : '+ New chat'}
        </Button>
      </div>

      {error && <p className="mt-5 text-[13px] font-semibold text-oxblood">{error}</p>}

      {loading ? (
        <p className="mt-10 text-[14px] font-semibold text-ink-soft">Loading…</p>
      ) : (
        <div className="mt-10 border-t-2 border-ink">
          <AnimatePresence initial={false}>
          {chats.map((chat, index) => (
            <motion.div
              key={chat.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.25, delay: index * 0.03 }}
              className="group flex items-center gap-4 border-b-2 border-ink"
            >
              <Link to={`/chats/${chat.id}`} className="flex min-w-0 flex-1 items-center gap-4 py-6 md:gap-6">
                <span className="w-10 shrink-0 font-display text-[24px] italic text-camel-dim">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[22px] font-semibold text-ink transition-colors duration-150 group-hover:text-oxblood">
                    {chat.title ?? 'Untitled occasion'}
                  </p>
                </div>
                <span
                  className={`shrink-0 border-2 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                    chat.status === 'ACTIVE'
                      ? 'border-oxblood text-oxblood'
                      : 'border-ink-soft text-ink-soft'
                  }`}
                >
                  {chat.status === 'ACTIVE' ? 'Open' : 'Applied'}
                </span>
                <span className="hidden w-20 shrink-0 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft sm:block">
                  {timeAgo(chat.updatedAt)}
                </span>
              </Link>
              {confirmingId === chat.id ? (
                <div className="flex shrink-0 items-center gap-3">
                  <button
                    onClick={() => handleDelete(chat.id)}
                    className="text-[11px] font-semibold uppercase tracking-[0.1em] text-oxblood"
                  >
                    Confirm?
                  </button>
                  <button
                    onClick={() => setConfirmingId(null)}
                    className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleDelete(chat.id)}
                  className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition-colors duration-150 hover:text-oxblood"
                >
                  × Delete
                </button>
              )}
            </motion.div>
          ))}
          </AnimatePresence>
          {chats.length === 0 && (
            <p className="border-b-2 border-ink py-10 text-[14px] font-semibold text-ink-soft">
              No chats yet. Start one above.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
