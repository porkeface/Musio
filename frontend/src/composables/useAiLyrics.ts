import { ref } from 'vue'

export function useAiLyrics() {
  const isTranslating = ref(false)

  /**
   * 翻译歌词（mock 实现，后续接真实 AI API）
   * @param lyrics 原始歌词文本数组
   * @param targetLang 目标语言，默认 'zh'
   * @returns 翻译后的歌词文本数组
   */
  async function translateLyrics(lyrics: string[], targetLang: string = 'zh'): Promise<string[]> {
    isTranslating.value = true
    try {
      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400))

      // TODO: 替换为真实 API 调用
      // const response = await fetch(`/api/ai/translate`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ lyrics, targetLang })
      // })
      // const data = await response.json()
      // return data.translated

      // Mock: 返回原文字数对应的翻译占位
      return lyrics.map(line => {
        if (!line.trim()) return ''
        return `[${targetLang}] ${line}`
      })
    } catch {
      return lyrics.map(() => '')
    } finally {
      isTranslating.value = false
    }
  }

  /**
   * 分析歌词情感（mock 实现）
   * @param lyrics 歌词文本数组
   * @returns 每行歌词的情感标注
   */
  async function analyzeSentiment(lyrics: string[]): Promise<{ line: number; sentiment: string }[]> {
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 600))

    // TODO: 替换为真实 API 调用
    const sentiments = ['positive', 'negative', 'neutral', 'energetic', 'calm']
    return lyrics.map((text, index) => ({
      line: index,
      sentiment: text.trim() ? sentiments[Math.floor(Math.random() * sentiments.length)] : 'neutral'
    }))
  }

  return { translateLyrics, analyzeSentiment, isTranslating }
}
