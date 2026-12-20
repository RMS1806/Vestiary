import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from './api'

export type UploadKind = 'wardrobe-item' | 'person-photo'
export type UploadPhase = 'uploading' | 'tagging'

export interface UploadEntry {
  id: string
  kind: UploadKind
  /** Which wardrobe tab was active when this upload started — used only to
   * decide where to show its live tile, since the real category isn't known
   * until tagging finishes. */
  startedOnTab?: string
  previewUrl: string
  phase: UploadPhase
  progress: number
  error: string | null
}

interface UploadQueueValue {
  uploads: UploadEntry[]
  /** Bumps once per successful wardrobe-item upload, so any mounted page can re-fetch. */
  wardrobeVersion: number
  /** Bumps once per successful person-photo upload. */
  photoVersion: number
  startWardrobeUpload: (file: File, startedOnTab: string) => void
  startPhotoUpload: (file: File) => void
  dismissUpload: (id: string) => void
}

const UploadQueueContext = createContext<UploadQueueValue | null>(null)

export function UploadQueueProvider({ children }: { children: ReactNode }) {
  const [uploads, setUploads] = useState<UploadEntry[]>([])
  const [wardrobeVersion, setWardrobeVersion] = useState(0)
  const [photoVersion, setPhotoVersion] = useState(0)
  const nextId = useRef(0)

  const update = useCallback((id: string, patch: Partial<UploadEntry>) => {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))
  }, [])

  const remove = useCallback((id: string) => {
    setUploads((prev) => {
      const entry = prev.find((u) => u.id === id)
      if (entry) URL.revokeObjectURL(entry.previewUrl)
      return prev.filter((u) => u.id !== id)
    })
  }, [])

  const startWardrobeUpload = useCallback(
    (file: File, startedOnTab: string) => {
      const id = `upload-${nextId.current++}`
      const previewUrl = URL.createObjectURL(file)
      setUploads((prev) => [
        ...prev,
        { id, kind: 'wardrobe-item', startedOnTab, previewUrl, phase: 'uploading', progress: 0, error: null },
      ])
      api
        .addWardrobeItem(file, (pct) => update(id, { progress: pct, phase: pct >= 100 ? 'tagging' : 'uploading' }))
        .then(() => {
          setWardrobeVersion((v) => v + 1)
          remove(id)
        })
        .catch((err) =>
          update(id, { error: err instanceof ApiError ? err.message : 'Could not reach the server.' })
        )
    },
    [remove, update]
  )

  const startPhotoUpload = useCallback(
    (file: File) => {
      const id = `upload-${nextId.current++}`
      const previewUrl = URL.createObjectURL(file)
      setUploads((prev) => [
        ...prev,
        { id, kind: 'person-photo', previewUrl, phase: 'uploading', progress: 0, error: null },
      ])
      api
        .uploadPersonPhoto(file, (pct) => update(id, { progress: pct }))
        .then(() => {
          setPhotoVersion((v) => v + 1)
          remove(id)
        })
        .catch((err) =>
          update(id, { error: err instanceof ApiError ? err.message : 'Could not reach the server.' })
        )
    },
    [remove, update]
  )

  return (
    <UploadQueueContext.Provider
      value={{ uploads, wardrobeVersion, photoVersion, startWardrobeUpload, startPhotoUpload, dismissUpload: remove }}
    >
      {children}
    </UploadQueueContext.Provider>
  )
}

export function useUploadQueue() {
  const ctx = useContext(UploadQueueContext)
  if (!ctx) throw new Error('useUploadQueue must be used within UploadQueueProvider')
  return ctx
}
