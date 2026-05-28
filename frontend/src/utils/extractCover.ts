const coverCache = new Map<string, string | null>()
const inFlight = new Map<string, Promise<string | null>>()

/**
 * 从后端 API 获取歌曲封面，返回 blob URL。结果会被缓存。
 * @param audioUrl 音频文件的 URL（仅用于兼容旧调用，实际不下载）
 * @param fingerprint 歌曲指纹（用于调用后端封面 API）
 * @returns 封面 blob URL，无封面时返回 null
 */
export async function extractCover(audioUrl: string, fingerprint?: string): Promise<string | null> {
  const key = fingerprint || audioUrl

  if (coverCache.has(key)) return coverCache.get(key)!
  if (inFlight.has(key)) return inFlight.get(key)!

  const promise = doExtract(key)
  inFlight.set(key, promise)

  try {
    return await promise
  } finally {
    inFlight.delete(key)
  }
}

async function doExtract(fingerprint: string): Promise<string | null> {
  try {
    const resp = await fetch(`/api/cover/${encodeURIComponent(fingerprint)}`)
    if (!resp.ok) {
      coverCache.set(fingerprint, null)
      return null
    }
    const blob = await resp.blob()
    const url = URL.createObjectURL(blob)
    coverCache.set(fingerprint, url)
    return url
  } catch {
    coverCache.set(fingerprint, null)
    return null
  }
}
