const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'
const TOKEN_KEY = 'vestiary_token'

export class ApiError extends Error {}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(init.body instanceof FormData) && init.body) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers })

  // A 401 with no token attached (e.g. a login attempt) means bad
  // credentials, not an expired session — let the server's own message
  // through instead of the generic one below.
  if (res.status === 401 && token) {
    clearToken()
    throw new ApiError('Your session ended. Sign in again.')
  }

  const text = await res.text()
  const body = text ? JSON.parse(text) : null

  if (!res.ok) {
    throw new ApiError(body?.error ?? `Request failed with status ${res.status}`)
  }

  return body as T
}

/**
 * fetch() has no upload-progress event, so a real "N% uploaded" readout
 * needs XMLHttpRequest instead. Used for the two multipart endpoints where
 * the file itself (not just the JSON round trip) is large enough to show
 * meaningful progress on.
 */
function xhrUpload<T>(path: string, form: FormData, onProgress?: (pct: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_URL}${path}`)
    const token = getToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status === 401) {
        clearToken()
        reject(new ApiError('Your session ended. Sign in again.'))
        return
      }
      const body = xhr.responseText ? JSON.parse(xhr.responseText) : null
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as T)
      } else {
        reject(new ApiError(body?.error ?? `Request failed with status ${xhr.status}`))
      }
    }
    xhr.onerror = () => reject(new ApiError('Could not reach the server.'))
    xhr.send(form)
  })
}

export type ChatSummary = {
  id: string
  title: string | null
  status: string
  createdAt: string
  updatedAt: string
}

export type ChatMessage = {
  id: string
  role: string
  content: string
  createdAt: string
}

export type OutfitCandidate = {
  id: string
  chatId: string
  rank: number
  itemIds: string[]
  reasoning: string | null
  renderedUrl: string | null
  status: string
}

export type FavoriteOutfit = {
  id: string
  itemIds: string[]
  reasoning: string | null
  renderedUrl: string
  createdAt: string
}

export type ChatDetail = ChatSummary & {
  personPhotoId: string | null
  appliedCandidateId: string | null
  readyForOptions: boolean
  messages: ChatMessage[]
  candidates: OutfitCandidate[]
}

export type WardrobeItem = {
  id: string
  blobUrl: string
  category: 'TOP' | 'BOTTOM' | 'SHOES'
  title: string
  color: string | null
  pattern: string | null
  formality: string | null
  season: string | null
  createdAt: string
  lastWornAt: string | null
  renderFailureCount: number
}

export type DetectedBatchItem = {
  previewUrl: string
  category: 'TOP' | 'BOTTOM' | 'SHOES'
  title: string
  color: string
  pattern: string
  formality: string
  season: string
}

export type PersonPhoto = {
  id: string
  blobUrl: string
  createdAt: string
}

export const api = {
  async login(username: string, password: string): Promise<void> {
    const { token } = await apiFetch<{ token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    setToken(token)
  },

  listChats: () => apiFetch<ChatSummary[]>('/chats'),
  startChat: () => apiFetch<ChatSummary>('/chats', { method: 'POST' }),
  getChat: (id: string) => apiFetch<ChatDetail>(`/chats/${id}`),
  deleteChat: (id: string) => apiFetch<void>(`/chats/${id}`, { method: 'DELETE' }),
  postMessage: (chatId: string, content: string) =>
    apiFetch<{ userMessage: ChatMessage; assistantMessage: ChatMessage; ready: boolean }>(
      `/chats/${chatId}/messages`,
      { method: 'POST', body: JSON.stringify({ content }) }
    ),
  generateOptions: (chatId: string, personPhotoId: string) =>
    apiFetch<OutfitCandidate[]>(`/chats/${chatId}/generate-options`, {
      method: 'POST',
      body: JSON.stringify({ personPhotoId }),
    }),
  applyCandidate: (chatId: string, candidateId: string) =>
    apiFetch<ChatDetail>(`/chats/${chatId}/candidates/${candidateId}/apply`, { method: 'POST' }),
  resetOutfit: (chatId: string) =>
    apiFetch<void>(`/chats/${chatId}/reset-outfit`, { method: 'POST' }),
  renderCandidate: (candidateId: string) =>
    apiFetch<OutfitCandidate>(`/outfits/candidates/${candidateId}/render`, { method: 'POST' }),
  swapCandidateItem: (candidateId: string, itemId: string) =>
    apiFetch<OutfitCandidate>(`/outfits/candidates/${candidateId}/swap`, {
      method: 'POST',
      body: JSON.stringify({ itemId }),
    }),

  listWardrobeItems: (category?: WardrobeItem['category']) =>
    apiFetch<WardrobeItem[]>(`/wardrobe-items${category ? `?category=${category}` : ''}`),
  addWardrobeItem: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData()
    form.append('file', file)
    return xhrUpload<WardrobeItem>('/wardrobe-items', form, onProgress)
  },
  deleteWardrobeItem: (id: string) =>
    apiFetch<void>(`/wardrobe-items/${id}`, { method: 'DELETE' }),
  detectWardrobeBatch: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData()
    form.append('file', file)
    return xhrUpload<DetectedBatchItem[]>('/wardrobe-items/batch/detect', form, onProgress)
  },
  confirmWardrobeBatch: (items: DetectedBatchItem[]) =>
    apiFetch<WardrobeItem[]>('/wardrobe-items/batch/confirm', {
      method: 'POST',
      body: JSON.stringify({
        items: items.map((item) => ({
          blobUrl: item.previewUrl,
          category: item.category,
          title: item.title,
          color: item.color,
          pattern: item.pattern,
          formality: item.formality,
          season: item.season,
        })),
      }),
    }),

  listPersonPhotos: () => apiFetch<PersonPhoto[]>('/person-photos'),
  uploadPersonPhoto: (file: File, onProgress?: (pct: number) => void) => {
    const form = new FormData()
    form.append('file', file)
    return xhrUpload<PersonPhoto>('/person-photos', form, onProgress)
  },
  deletePersonPhoto: (id: string) =>
    apiFetch<void>(`/person-photos/${id}`, { method: 'DELETE' }),

  getBalance: () => apiFetch<{ credits: number }>('/account/balance'),

  listFavorites: () => apiFetch<FavoriteOutfit[]>('/favorites'),
  saveFavorite: (candidateId: string) =>
    apiFetch<FavoriteOutfit>('/favorites', {
      method: 'POST',
      body: JSON.stringify({ candidateId }),
    }),
  deleteFavorite: (id: string) => apiFetch<void>(`/favorites/${id}`, { method: 'DELETE' }),
}
