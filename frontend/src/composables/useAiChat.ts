import { ref, type Ref } from 'vue'
import type { Song } from '@/types/song'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface DjCommentary {
  commentary: string
}

export interface PlaylistResult {
  songs: Array<{ title: string; artist: string; reason: string }>
  explanation: string
}

export function useAiChat() {
  const messages: Ref<ChatMessage[]> = ref([])
  const isStreaming = ref(false)
  const error: Ref<string | null> = ref(null)

  /**
   * 发送消息并处理 SSE 流式响应
   */
  async function sendMessage(content: string, currentSong?: Song | null) {
    error.value = null

    // 1. 添加用户消息
    const userMessage: ChatMessage = { role: 'user', content }
    messages.value = [...messages.value, userMessage]

    // 2. 添加空的 assistant 消息（用于流式填充）
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' }
    messages.value = [...messages.value, assistantMessage]
    const assistantIndex = messages.value.length - 1

    isStreaming.value = true

    try {
      // 3. 构建上下文
      const context: Record<string, unknown> = {}
      if (currentSong) {
        context.currentSong = {
          title: currentSong.title,
          artist: currentSong.artist,
          album: currentSong.album,
        }
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.value.slice(0, -1), // 不包含空的 assistant 消息
          context,
        }),
      })

      if (!res.ok) {
        throw new Error(`请求失败: ${res.status}`)
      }

      const reader = res.body?.getReader()
      if (!reader) {
        throw new Error('无法读取响应流')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      // 4. 解析 SSE 流
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        // 按行解析 SSE
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 保留不完整的行

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue

          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6)

            if (data === '[DONE]') {
              break
            }

            try {
              const parsed = JSON.parse(data)

              // 兼容多种 SSE 数据格式
              let token = ''
              if (typeof parsed === 'string') {
                token = parsed
              } else if (typeof parsed.text === 'string') {
                token = parsed.text
              } else if (typeof parsed.chunk === 'string') {
                token = parsed.chunk
              } else if (typeof parsed.content === 'string') {
                token = parsed.content
              } else if (typeof parsed.delta === 'string') {
                token = parsed.delta
              } else if (parsed.choices?.[0]?.delta?.content) {
                token = parsed.choices[0].delta.content
              }

              if (token) {
                // 不可变更新 assistant 消息
                const updated = [...messages.value]
                updated[assistantIndex] = {
                  ...updated[assistantIndex],
                  content: updated[assistantIndex].content + token,
                }
                messages.value = updated
              }
            } catch {
              // 非 JSON 格式，可能是 Vercel AI SDK 的 0:"text" 格式
              // 尝试提取文本内容
              const match = trimmed.match(/^\d+:"(.*)"$/)
              if (match) {
                const token = match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\')
                const updated = [...messages.value]
                updated[assistantIndex] = {
                  ...updated[assistantIndex],
                  content: updated[assistantIndex].content + token,
                }
                messages.value = updated
              }
            }
          }
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '发送消息失败'
      error.value = msg
      // 移除空的 assistant 消息
      if (messages.value[assistantIndex]?.content === '') {
        messages.value = messages.value.filter((_, i) => i !== assistantIndex)
      }
    } finally {
      isStreaming.value = false
    }
  }

  /**
   * 清空对话
   */
  function clearChat() {
    messages.value = []
    error.value = null
  }

  /**
   * 请求 DJ 解说
   */
  async function requestDjCommentary(song: {
    title: string
    artist: string
    album?: string
  }): Promise<string> {
    try {
      const res = await fetch('/api/ai/dj-commentary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(song),
      })

      if (!res.ok) {
        throw new Error(`请求失败: ${res.status}`)
      }

      const data = await res.json()
      return data.commentary ?? ''
    } catch (e) {
      const msg = e instanceof Error ? e.message : '获取 DJ 解说失败'
      error.value = msg
      return ''
    }
  }

  /**
   * 生成播放列表
   */
  async function generatePlaylist(prompt: string): Promise<PlaylistResult | null> {
    try {
      const res = await fetch('/api/ai/generate-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      })

      if (!res.ok) {
        throw new Error(`请求失败: ${res.status}`)
      }

      const data = await res.json()
      return {
        songs: data.songs ?? [],
        explanation: data.explanation ?? '',
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '生成播放列表失败'
      error.value = msg
      return null
    }
  }

  return {
    messages,
    isStreaming,
    error,
    sendMessage,
    clearChat,
    requestDjCommentary,
    generatePlaylist,
  }
}
