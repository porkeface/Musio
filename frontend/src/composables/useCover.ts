import { ref, watch, type Ref } from 'vue'
import { extractCover } from '@/utils/extractCover'
import type { Song } from '@/types/song'

/**
 * 响应式封面提取。传入歌曲，返回封面 data URL。
 * 无封面时返回 null，调用方可降级为渐变色。
 */
export function useCover(song: Ref<Song | null>) {
  const coverUrl = ref<string | null>(null)
  const loading = ref(false)

  watch(song, async (newSong) => {
    if (!newSong) {
      coverUrl.value = null
      return
    }
    loading.value = true
    coverUrl.value = await extractCover(newSong.url, newSong.fingerprint)
    loading.value = false
  }, { immediate: true })

  return { coverUrl, loading }
}
