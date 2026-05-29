import { ref, type Ref, watch } from 'vue'
import type { Song } from '@/types/song'

export interface SongReference {
  fingerprint: string
  title: string
  artist: string
  album?: string | null
  reason?: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  songs?: SongReference[]
}

export interface PlaylistResult {
  songs: Array<{ fingerprint: string; title: string; artist: string; album: string | null }>
  explanation: string
}

const STORAGE_KEY = 'musio-ai-chat-messages'

export function useAiChat() {
  const messages: Ref<ChatMessage[]> = ref(
    (() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY)
        return stored ? JSON.parse(stored) : []
      } catch {
        return []
      }
    })()
  )
  const isStreaming = ref(false)
  const error: Ref<string | null> = ref(null)
  let abortController: AbortController | null = null

  watch(messages, (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      // localStorage 满了或其他错误，忽略
    }
  }, { deep: true })

  /**
   * 发送消息并处理 SSE 流式响应
   */
  async function sendMessage(content: string, currentSong?: Song | null, playlist?: Array<{ title: string; artist: string }>) {
    error.value = null

    // 1. 添加用户消息
    const userMessage: ChatMessage = { role: 'user', content }
    messages.value = [...messages.value, userMessage]

    // 2. 添加空的 assistant 消息（用于流式填充）
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' }
    messages.value = [...messages.value, assistantMessage]
    const assistantIndex = messages.value.length - 1

    // 取消之前的请求
    if (abortController) {
      abortController.abort()
    }
    abortController = new AbortController()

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

      if (playlist && playlist.length > 0) {
        context.playlist = playlist.map(s => ({ title: s.title, artist: s.artist }))
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages.value.slice(0, -1), // 不包含空的 assistant 消息
          context,
        }),
        signal: abortController.signal,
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
      let streamDone = false

      // 4. 解析 SSE 流
      while (!streamDone) {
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
              streamDone = true
              break
            }

            try {
              const parsed = JSON.parse(data)

              // 新格式：带 type 字段
              if (parsed.type === 'text' && typeof parsed.content === 'string') {
                const updated = [...messages.value]
                updated[assistantIndex] = {
                  ...updated[assistantIndex],
                  content: updated[assistantIndex].content + parsed.content,
                }
                messages.value = updated
              } else if (parsed.type === 'tool_result' && Array.isArray(parsed.songs)) {
                // 工具返回的歌曲推荐结果
                const updated = [...messages.value]
                updated[assistantIndex] = {
                  ...updated[assistantIndex],
                  songs: [
                    ...(updated[assistantIndex].songs || []),
                    ...parsed.songs.map((s: any) => ({
                      fingerprint: s.fingerprint,
                      title: s.title,
                      artist: s.artist,
                      album: s.album,
                      reason: s.reason || '',
                    })),
                  ],
                }
                messages.value = updated
              } else {
                // 兼容旧格式：纯文本 chunk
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
                  const updated = [...messages.value]
                  updated[assistantIndex] = {
                    ...updated[assistantIndex],
                    content: updated[assistantIndex].content + token,
                  }
                  messages.value = updated
                }
              }
            } catch {
              // 非 JSON 格式，可能是 Vercel AI SDK 的 0:"text" 格式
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
      if (e instanceof DOMException && e.name === 'AbortError') {
        // 请求被取消，不显示错误
        return
      }
      const msg = e instanceof Error ? e.message : '发送消息失败'
      error.value = msg
      // 移除空的 assistant 消息
      if (messages.value[assistantIndex]?.content === '') {
        messages.value = messages.value.filter((_, i) => i !== assistantIndex)
      }
    } finally {
      isStreaming.value = false
      abortController = null
    }
  }

  /**
   * 清空对话
   */
  function clearChat() {
    // 先停止正在进行的流式请求，避免 stale index 写入
    stopStreaming()
    messages.value = []
    error.value = null
    localStorage.removeItem(STORAGE_KEY)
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

  /**
   * 停止当前流式请求
   */
  function stopStreaming() {
    if (abortController) {
      abortController.abort()
    }
  }

  return {
    messages,
    isStreaming,
    error,
    sendMessage,
    clearChat,
    stopStreaming,
    generatePlaylist,
  }
}
