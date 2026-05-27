const STORAGE_KEY = 'musio_recently_played'
const MAX_RECENT = 20

export interface RecentSong {
  id: number
  title: string
  artist: string
  url: string
  format?: string
  playedAt: number
}

export function getRecentlyPlayed(): RecentSong[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function addRecentlyPlayed(song: { id: number; title: string; artist: string; url: string; format?: string }): void {
  const list = getRecentlyPlayed().filter(s => s.id !== song.id)
  list.unshift({ ...song, playedAt: Date.now() })
  if (list.length > MAX_RECENT) list.length = MAX_RECENT
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function clearRecentlyPlayed(): void {
  localStorage.removeItem(STORAGE_KEY)
}
