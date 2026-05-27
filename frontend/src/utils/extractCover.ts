import { parseBlob } from 'music-metadata'

const coverCache = new Map<string, string | null>()
const inFlight = new Map<string, Promise<string | null>>()

/**
 * 从音频文件中提取内嵌封面，返回 data URL。结果会被缓存。
 * @param audioUrl 音频文件的 URL（如 /uploads/xxx.mp3）
 * @param cacheKey 缓存键（默认用 audioUrl）
 * @returns 封面 data URL，无封面时返回 null
 */
export async function extractCover(audioUrl: string, cacheKey?: string): Promise<string | null> {
  const key = cacheKey || audioUrl

  if (coverCache.has(key)) return coverCache.get(key)!
  if (inFlight.has(key)) return inFlight.get(key)!

  const promise = doExtract(audioUrl, key)
  inFlight.set(key, promise)

  try {
    return await promise
  } finally {
    inFlight.delete(key)
  }
}

async function doExtract(audioUrl: string, key: string): Promise<string | null> {
  try {
    const resp = await fetch(audioUrl)
    if (!resp.ok) return null
    const blob = await resp.blob()
    const metadata = await parseBlob(blob)
    const pic = metadata.common.picture?.[0]
    if (!pic) {
      coverCache.set(key, null)
      return null
    }
    const dataUrl = `data:${pic.format};base64,${arrayBufferToBase64(pic.data)}`
    coverCache.set(key, dataUrl)
    return dataUrl
  } catch {
    coverCache.set(key, null)
    return null
  }
}

function arrayBufferToBase64(buffer: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < buffer.length; i++) {
    binary += String.fromCharCode(buffer[i])
  }
  return btoa(binary)
}
