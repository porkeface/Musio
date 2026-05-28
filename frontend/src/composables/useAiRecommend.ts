import { ref } from 'vue'
import type { Song } from '@/types/song'

export interface AiRecommendation {
  song: Song
  score: number
  reason: string
}

export function useAiRecommend() {
  const recommendations = ref<AiRecommendation[]>([])
  const loading = ref(false)

  /**
   * 获取 AI 推荐（mock 实现，后续接真实 AI API）
   * @param fingerprint 当前歌曲指纹
   * @param allSongs 全部歌曲列表（用于 mock 随机选取）
   */
  async function fetchRecommendations(fingerprint: string, allSongs: Song[]): Promise<void> {
    loading.value = true
    recommendations.value = []

    try {
      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 500))

      // TODO: 替换为真实 API 调用
      // const response = await fetch(`/api/ai/recommendations/${fingerprint}`)
      // const data = await response.json()
      // recommendations.value = data.recommendations

      // Mock: 从全部歌曲中随机选取（排除当前歌曲），附带模拟分数
      const others = allSongs.filter(s => s.fingerprint !== fingerprint)
      const shuffled = [...others].sort(() => Math.random() - 0.5)
      const picked = shuffled.slice(0, Math.min(5, shuffled.length))

      const reasons = [
        '风格相似',
        '节奏匹配',
        '你可能喜欢',
        '同类型推荐',
        '心情契合'
      ]

      recommendations.value = picked.map((song, i) => ({
        song,
        score: Math.round(60 + Math.random() * 35),
        reason: reasons[i % reasons.length]
      }))
    } catch {
      recommendations.value = []
    } finally {
      loading.value = false
    }
  }

  /**
   * 分析歌曲（mock 实现）
   * @param fingerprint 歌曲指纹
   * @returns 分析结果
   */
  async function analyzeSong(fingerprint: string): Promise<{ genre: string; mood: string; bpm: number }> {
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 1200))

    // TODO: 替换为真实 API 调用
    // const response = await fetch(`/api/ai/analyze/${fingerprint}`, { method: 'POST' })
    // return await response.json()

    // Mock
    const genres = ['Pop', 'Rock', 'R&B', 'Electronic', 'Jazz', 'Classical', 'Hip-Hop']
    const moods = ['energetic', 'calm', 'neutral']
    return {
      genre: genres[Math.floor(Math.random() * genres.length)],
      mood: moods[Math.floor(Math.random() * moods.length)],
      bpm: Math.round(80 + Math.random() * 80)
    }
  }

  return { recommendations, loading, fetchRecommendations, analyzeSong }
}
