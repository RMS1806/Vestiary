import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { clearToken } from '../lib/api'
import { UploadQueueProvider, useUploadQueue } from '../lib/uploadQueue'

const navItems = [
  { to: '/wardrobe', label: 'Wardrobe' },
  { to: '/chats', label: 'Chats' },
  { to: '/lookbook', label: 'Lookbook' },
]

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function AppShell() {
  return (
    <UploadQueueProvider>
      <AppShellContent />
    </UploadQueueProvider>
  )
}

function uploadLabel(u: { kind: string; phase: string }) {
  if (u.kind === 'wardrobe-item') return u.phase === 'uploading' ? 'Uploading item' : 'Tagging item'
  return 'Uploading photo'
}

/** Desktop sidebar version: one line per upload, with its own progress bar. */
function UploadIndicator() {
  const { uploads, dismissUpload } = useUploadQueue()
  if (uploads.length === 0) return null

  return (
    <div className="border-t border-parchment/20 pt-3">
      {uploads.map((u) => (
        <div key={u.id} className="mb-2 last:mb-0">
          {u.error ? (
            <button
              onClick={() => dismissUpload(u.id)}
              className="text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-camel transition-colors duration-150 hover:text-parchment"
            >
              Upload failed — dismiss
            </button>
          ) : (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-parchment/70">
                {uploadLabel(u)} · {u.progress}%
              </p>
              <div className="mt-1 h-1 w-full max-w-[160px] overflow-hidden border border-parchment/30">
                <div
                  className="h-full bg-camel transition-[width] duration-200"
                  style={{ width: `${u.progress}%` }}
                />
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

/** Mobile version: a single full-width bar under the top nav, not crammed into it. */
function MobileUploadBar() {
  const { uploads, dismissUpload } = useUploadQueue()
  if (uploads.length === 0) return null
  const u = uploads[0]

  return (
    <div className="border-b border-ink/20 bg-oxblood px-4 py-2 md:hidden">
      {u.error ? (
        <button
          onClick={() => dismissUpload(u.id)}
          className="text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-camel"
        >
          Upload failed — dismiss
        </button>
      ) : (
        <>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-parchment/70">
            {uploadLabel(u)} · {u.progress}%{uploads.length > 1 ? ` (+${uploads.length - 1} more)` : ''}
          </p>
          <div className="mt-1 h-1 w-full overflow-hidden border border-parchment/30">
            <div
              className="h-full bg-camel transition-[width] duration-200"
              style={{ width: `${u.progress}%` }}
            />
          </div>
        </>
      )}
    </div>
  )
}

function AppShellContent() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="flex items-center justify-between gap-3 bg-oxblood px-4 py-4 md:w-[300px] md:shrink-0 md:flex-col md:items-stretch md:justify-between md:gap-6 md:px-9 md:py-10">
        <div className="flex items-center gap-4 md:block">
          <a href="/" className="font-display text-[22px] italic leading-none text-parchment md:text-[46px]">
            Vestiary
          </a>
          <nav className="flex items-center gap-1 md:mt-16 md:flex-col md:items-start md:gap-3">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.to)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-2 text-[13px] font-semibold transition-colors duration-150 md:px-4 md:text-[22px] ${
                    isActive
                      ? 'bg-parchment text-oxblood'
                      : 'text-parchment/70 hover:text-parchment'
                  }`}
                >
                  {item.label}
                </NavLink>
              )
            })}
          </nav>
        </div>
        <div className="flex items-center gap-4 md:block">
          <div className="hidden md:block">
            <UploadIndicator />
          </div>
          <p className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-camel md:block">
            Judging access
          </p>
          <button
            onClick={() => {
              clearToken()
              navigate('/login')
            }}
            className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.12em] text-parchment/70 transition-colors duration-150 hover:text-parchment md:mt-3 md:text-[12px]"
          >
            Sign out →
          </button>
        </div>
      </aside>
      <MobileUploadBar />
      <main className="min-w-0 flex-1 overflow-y-auto bg-parchment">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
