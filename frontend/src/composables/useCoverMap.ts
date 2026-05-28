import { ref, watch, type Ref } from 'vue'
import { extractCover } from '@/utils/extractCover'
import type { Song } from '@/types/song'

/**
 * 批量提取歌曲封面。传入歌曲列表，返回 fingerprint → coverUrl 的响应式 Map。
 * 利用 extractCover 内置缓存，不会重复请求同一首歌。
 */
export function useCoverMap(songs: Ref<Song[]>) {
  const coverMap = ref<Record<string, string | null>>({})

  watch(songs, async (newSongs) => {
    for (const song of newSongs) {
      if (coverMap.value[song.fingerprint] !== undefined) continue
      extractCover(song.url, song.fingerprint).then(url => {
        coverMap.value = { ...coverMap.value, [song.fingerprint]: url }
      })
    }
  }, { immediate: true })

  return { coverMap }
}
