<template>
  <Teleport to="body">
    <Transition name="chat-slide">
      <div v-if="songsStore.aiChatVisible" class="chat-overlay" @click.self="songsStore.toggleAiChat">
        <div class="chat-panel">
          <!-- 头部 -->
          <div class="chat-header">
            <div class="chat-header-top">
              <div class="chat-title">
                <div class="ai-avatar-wrapper">
                  <i class="fas fa-robot"></i>
                </div>
                <div class="title-text">
                  <span class="title-main">AI 音乐助手</span>
                  <span class="title-sub">随时为你推荐</span>
                </div>
              </div>
              <div class="chat-actions">
                <button v-if="isStreaming" class="chat-action-btn stop-btn" @click="stopStreaming" title="停止生成">
                  <i class="fas fa-stop"></i>
                </button>
                <button class="chat-action-btn" @click="clearChat" title="清空对话">
                  <i class="fas fa-trash-alt"></i>
                </button>
                <button class="chat-action-btn" @click="songsStore.toggleAiChat" title="关闭">
                  <i class="fas fa-times"></i>
                </button>
              </div>
            </div>
            <!-- 当前歌曲迷你条 -->
            <div v-if="songsStore.currentSong" class="now-playing-bar">
              <div class="now-playing-visualizer">
                <span></span><span></span><span></span>
              </div>
              <span class="now-playing-text">
                正在播放: {{ songsStore.currentSong.title }} - {{ songsStore.currentSong.artist }}
              </span>
            </div>
          </div>

          <!-- 消息列表 -->
          <div class="chat-messages" ref="messagesContainer">
            <!-- 空状态 -->
            <div v-if="messages.length === 0" class="chat-welcome">
              <div class="welcome-glow"></div>
              <div class="welcome-avatar">
                <div class="avatar-ring"></div>
                <i class="fas fa-robot"></i>
              </div>
              <h3 class="welcome-title">Musio AI</h3>
              <p class="welcome-sub">你的专属音乐顾问，聊聊音乐吧</p>
              <div class="suggested-prompts">
                <button
                  v-for="(prompt, i) in suggestedPrompts"
                  :key="prompt"
                  class="prompt-chip"
                  :style="{ animationDelay: `${i * 0.08}s` }"
                  @click="handleSend(prompt)"
                >
                  <i :class="promptIcons[i]"></i>
                  <span>{{ prompt }}</span>
                </button>
              </div>
            </div>

            <!-- 消息气泡 -->
            <div
              v-for="(msg, i) in messages"
              :key="i"
              class="chat-message"
              :class="msg.role"
            >
              <div class="message-avatar" :class="msg.role">
                <i :class="msg.role === 'user' ? 'fas fa-user' : 'fas fa-robot'"></i>
              </div>
              <div class="message-bubble">
                <div class="message-content" v-html="renderMarkdown(msg.content)"></div>
                <!-- 歌曲卡片区域 -->
                <div v-if="msg.songs && msg.songs.length > 0" class="songs-container">
                  <div class="songs-header">
                    <span class="songs-label">
                      <i class="fas fa-music"></i> 为你推荐
                    </span>
                    <button class="play-all-btn" @click="handlePlayAll(msg.songs)">
                      <i class="fas fa-play"></i> 全部播放
                    </button>
                  </div>
                  <div class="songs-list">
                    <AiSongCard
                      v-for="(song, si) in msg.songs"
                      :key="song.fingerprint"
                      :song="song"
                      :index="si"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- 流式加载指示器 -->
            <div
              v-if="isStreaming && lastMessageEmpty"
              class="chat-message assistant"
            >
              <div class="message-avatar ai">
                <i class="fas fa-robot"></i>
              </div>
              <div class="message-bubble">
                <div class="streaming-indicator">
                  <div class="equalizer">
                    <span></span><span></span><span></span><span></span>
                  </div>
                  <span class="streaming-text">AI 正在思考...</span>
                </div>
              </div>
            </div>

            <!-- 错误提示 -->
            <div v-if="error" class="chat-error">
              <i class="fas fa-exclamation-circle"></i>
              <span>{{ error }}</span>
            </div>
          </div>

          <!-- 输入区域 -->
          <div class="chat-input-area">
            <div class="input-wrapper">
              <input
                v-model="inputText"
                @keydown.enter.prevent="handleSend()"
                placeholder="聊聊音乐..."
                :disabled="isStreaming"
                class="chat-input"
              />
              <button
                v-if="isStreaming"
                @click="stopStreaming"
                class="stop-inline-btn"
                aria-label="停止"
              >
                <i class="fas fa-stop"></i>
              </button>
              <button
                v-else
                @click="handleSend()"
                :disabled="!inputText.trim()"
                class="send-btn"
                aria-label="发送"
              >
                <i class="fas fa-paper-plane"></i>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useSongsStore } from '@/store/songs'
import { useAiChat, type SongReference } from '@/composables/useAiChat'
import AiSongCard from './AiSongCard.vue'

const songsStore = useSongsStore()
const { messages, isStreaming, error, sendMessage, clearChat, stopStreaming } = useAiChat()

const inputText = ref('')
const messagesContainer = ref<HTMLElement>()

const suggestedPrompts = computed(() => {
  const song = songsStore.currentSong
  if (song) {
    return [
      `推荐和"${song.title}"类似的歌`,
      '这首歌是什么风格？',
      '帮我创建一个运动歌单',
      '我的播放习惯是怎样的？',
    ]
  }
  return [
    '推荐一些适合深夜听的歌',
    '帮我创建一个运动歌单',
    '我的播放习惯是怎样的？',
    '推荐一些轻松的歌',
  ]
})

const promptIcons = computed(() => {
  const song = songsStore.currentSong
  if (song) {
    return ['fas fa-wand-magic-sparkles', 'fas fa-guitar', 'fas fa-list-music', 'fas fa-chart-line']
  }
  return ['fas fa-moon', 'fas fa-list-music', 'fas fa-chart-line', 'fas fa-leaf']
})

const lastMessageEmpty = computed(() => {
  const last = messages.value[messages.value.length - 1]
  return last?.role === 'assistant' && last?.content === ''
})

async function handleSend(text?: string) {
  const content = (text ?? inputText.value).trim()
  if (!content || isStreaming.value) return
  inputText.value = ''
  await sendMessage(content, songsStore.currentSong, songsStore.songs)
}

// 自动滚动到底部
watch(
  messages,
  () => {
    nextTick(() => {
      if (messagesContainer.value) {
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
      }
    })
  },
  { deep: true }
)

function renderMarkdown(text: string): string {
  if (!text) return ''

  let html = text
    // 先移除 ```songs 代码块（由 tool_result 单独处理，不应显示给用户）
    .replace(/```songs\s*[\r\n]+[\s\S]*?[\r\n]+```/g, '')
    // HTML 转义（防止 XSS）
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // 代码块 ```...```
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')

  // 行内代码 `...`
  html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')

  // 标题 ### / ## / #
  html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>')
  html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>')

  // 粗体和斜体
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')

  // 分隔线 ---
  html = html.replace(/^---$/gm, '<hr>')

  // 无序列表 - item
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>')
  // 连续 <li> 包裹为 <ul>
  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>')

  // 有序列表 1. item
  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
  // 注意：有序和无序的 li 会混在一起，这里简单处理

  // 换行
  html = html.replace(/\n/g, '<br>')

  // 清理多余的 <br> 在块级元素前后
  html = html.replace(/<br><(h[234]|ul|ol|hr|pre)/g, '<$1')
  html = html.replace(/<\/(h[234]|ul|ol|pre)><br>/g, '</$1>')

  return html
}

/** 播放全部推荐歌曲 */
function handlePlayAll(songs: SongReference[]) {
  // 找到完整的 Song 对象
  const fullSongs = songs
    .map(rec => songsStore.songs.find(s => s.fingerprint === rec.fingerprint))
    .filter(Boolean)

  if (fullSongs.length === 0) return

  // 播放第一首，其余加入队列
  songsStore.setCurrentSong(fullSongs[0])
  for (let i = 1; i < fullSongs.length; i++) {
    songsStore.addToQueue(fullSongs[i])
  }
}
</script>

<style scoped>
.chat-overlay {
  position: fixed;
  inset: 0;
  z-index: 6000;
  display: flex;
  justify-content: flex-end;
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(4px);
}

.chat-panel {
  width: 420px;
  max-width: 90vw;
  height: 100%;
  background: linear-gradient(180deg, rgba(20, 20, 25, 0.98) 0%, rgba(15, 15, 20, 0.99) 100%);
  backdrop-filter: blur(40px);
  border-left: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  box-shadow: -20px 0 60px rgba(0, 0, 0, 0.6);
  position: relative;
  overflow: hidden;
}

/* 面板顶部光晕 */
.chat-panel::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(ellipse at 30% 20%, rgba(255, 107, 107, 0.03) 0%, transparent 50%);
  pointer-events: none;
  z-index: 0;
}

/* 头部 */
.chat-header {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.chat-header-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 12px;
}

.chat-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ai-avatar-wrapper {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--accent) 0%, #ff9b9b 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
  box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
}

.title-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.title-main {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.3px;
}

.title-sub {
  font-size: 11px;
  color: var(--text-muted);
}

.chat-actions {
  display: flex;
  gap: 2px;
}

.chat-action-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 13px;
  cursor: pointer;
  padding: 8px;
  border-radius: 10px;
  transition: all 0.2s;
}

.chat-action-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.06);
}

.stop-btn {
  color: var(--accent);
}
.stop-btn:hover {
  background: var(--accent-bg);
}

/* 正在播放条 */
.now-playing-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 20px 10px;
  background: rgba(255, 107, 107, 0.04);
  border-top: 1px solid rgba(255, 255, 255, 0.03);
}

.now-playing-visualizer {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
}

.now-playing-visualizer span {
  width: 3px;
  background: var(--accent);
  border-radius: 1px;
  animation: equalizer-bounce 1.2s ease-in-out infinite;
}

.now-playing-visualizer span:nth-child(1) { height: 6px; animation-delay: 0s; }
.now-playing-visualizer span:nth-child(2) { height: 10px; animation-delay: 0.2s; }
.now-playing-visualizer span:nth-child(3) { height: 4px; animation-delay: 0.4s; }

@keyframes equalizer-bounce {
  0%, 100% { transform: scaleY(0.4); }
  50% { transform: scaleY(1); }
}

.now-playing-text {
  font-size: 12px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 消息列表 */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px 16px 8px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.08) transparent;
  position: relative;
  z-index: 1;
}

/* 欢迎状态 */
.chat-welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 24px;
  text-align: center;
  position: relative;
}

.welcome-glow {
  position: absolute;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 107, 107, 0.12) 0%, transparent 70%);
  filter: blur(40px);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -60%);
  pointer-events: none;
}

.welcome-avatar {
  position: relative;
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4px;
}

.welcome-avatar i {
  font-size: 30px;
  color: var(--accent);
  position: relative;
  z-index: 1;
}

.avatar-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(255, 107, 107, 0.2);
  animation: ring-pulse 3s ease-in-out infinite;
}

@keyframes ring-pulse {
  0%, 100% { transform: scale(1); opacity: 0.3; }
  50% { transform: scale(1.1); opacity: 0.6; }
}

.welcome-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: -0.5px;
  background: linear-gradient(135deg, #fff 0%, rgba(255, 255, 255, 0.7) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.welcome-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 20px;
  line-height: 1.5;
}

.suggested-prompts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 320px;
}

.prompt-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: var(--text-secondary);
  font-size: 13px;
  padding: 11px 16px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  text-align: left;
  animation: chip-slide-in 0.4s cubic-bezier(0.23, 1, 0.32, 1) both;
}

.prompt-chip i {
  font-size: 14px;
  color: var(--accent);
  opacity: 0.7;
  width: 18px;
  text-align: center;
  flex-shrink: 0;
}

.prompt-chip:hover {
  color: var(--text-primary);
  border-color: rgba(255, 107, 107, 0.3);
  background: rgba(255, 107, 107, 0.08);
  transform: translateX(4px);
}

.prompt-chip:hover i {
  opacity: 1;
}

@keyframes chip-slide-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 消息气泡 */
.chat-message {
  display: flex;
  gap: 10px;
  max-width: 88%;
  animation: message-in 0.3s cubic-bezier(0.23, 1, 0.32, 1);
}

@keyframes message-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.chat-message.user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.chat-message.assistant {
  align-self: flex-start;
}

.message-avatar {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 12px;
}

.message-avatar.user {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-secondary);
}

.message-avatar.assistant,
.message-avatar.ai {
  background: linear-gradient(135deg, var(--accent) 0%, #ff9b9b 100%);
  color: #fff;
  box-shadow: 0 2px 8px rgba(255, 107, 107, 0.2);
}

.message-bubble {
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
  position: relative;
  overflow: hidden;
  min-width: 0;
}

.chat-message.user .message-bubble {
  background: linear-gradient(135deg, var(--accent) 0%, #e85d5d 100%);
  color: #fff;
  border-bottom-right-radius: 4px;
  box-shadow: 0 2px 12px rgba(255, 107, 107, 0.15);
}

.chat-message.assistant .message-bubble {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: var(--text-primary);
  border-bottom-left-radius: 4px;
  backdrop-filter: blur(10px);
}

/* 歌曲卡片容器 */
.songs-container {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  min-width: 0;
  overflow: hidden;
}

.songs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.songs-label {
  font-size: 12px;
  color: rgba(165, 216, 255, 0.8);
  display: flex;
  align-items: center;
  gap: 6px;
}

.songs-label i {
  font-size: 11px;
}

.play-all-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  padding: 4px 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 5px;
  transition: all 0.2s;
}

.play-all-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.9);
  border-color: rgba(165, 216, 255, 0.3);
}

.play-all-btn i {
  font-size: 10px;
}

.songs-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 360px;
  overflow-y: auto;
}

.songs-list::-webkit-scrollbar {
  width: 4px;
}

.songs-list::-webkit-scrollbar-track {
  background: transparent;
}

.songs-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

/* 流式输出指示器 */
.streaming-indicator {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 2px 0;
}

.equalizer {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
}

.equalizer span {
  width: 3px;
  background: var(--accent);
  border-radius: 1.5px;
  animation: eq-bar 0.8s ease-in-out infinite;
}

.equalizer span:nth-child(1) { height: 8px; animation-delay: 0s; }
.equalizer span:nth-child(2) { height: 14px; animation-delay: 0.15s; }
.equalizer span:nth-child(3) { height: 6px; animation-delay: 0.3s; }
.equalizer span:nth-child(4) { height: 11px; animation-delay: 0.45s; }

@keyframes eq-bar {
  0%, 100% { transform: scaleY(0.3); }
  50% { transform: scaleY(1); }
}

.streaming-text {
  font-size: 13px;
  color: var(--text-muted);
  font-style: italic;
}

/* 消息内容样式 */
.message-content :deep(strong) {
  font-weight: 600;
  color: inherit;
}

.message-content :deep(em) {
  font-style: italic;
  opacity: 0.9;
}

.message-content :deep(h2) {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 14px 0 6px;
  letter-spacing: -0.3px;
}

.message-content :deep(h3) {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 12px 0 4px;
}

.message-content :deep(h4) {
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  margin: 10px 0 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.message-content :deep(ul) {
  margin: 6px 0;
  padding-left: 0;
  list-style: none;
}

.message-content :deep(li) {
  margin: 4px 0;
  padding-left: 16px;
  position: relative;
}

.message-content :deep(li)::before {
  content: '•';
  color: var(--accent);
  position: absolute;
  left: 0;
  font-weight: bold;
}

.message-content :deep(hr) {
  border: none;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  margin: 12px 0;
}

.message-content :deep(pre) {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 12px 14px;
  overflow-x: auto;
  font-size: 13px;
  margin: 8px 0;
  font-family: 'SF Mono', 'Fira Code', monospace;
}

.message-content :deep(.inline-code) {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 13px;
  font-family: 'SF Mono', 'Fira Code', monospace;
}

/* 错误提示 */
.chat-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 12px;
  background: rgba(255, 107, 107, 0.08);
  border: 1px solid rgba(255, 107, 107, 0.15);
  color: var(--accent);
  font-size: 13px;
  align-self: center;
  animation: message-in 0.3s ease;
}

/* 输入区域 */
.chat-input-area {
  padding: 12px 16px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.04);
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.input-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 4px 4px 4px 16px;
  transition: all 0.25s;
}

.input-wrapper:focus-within {
  border-color: rgba(255, 107, 107, 0.3);
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 0 0 3px rgba(255, 107, 107, 0.06);
}

.chat-input {
  flex: 1;
  background: none;
  border: none;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  padding: 8px 0;
  min-width: 0;
}

.chat-input::placeholder {
  color: var(--text-muted);
}

.chat-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-btn,
.stop-inline-btn {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  border: none;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.send-btn {
  background: var(--accent);
  color: #fff;
}

.send-btn:hover:not(:disabled) {
  background: var(--accent-hover);
  transform: scale(1.05);
}

.send-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.stop-inline-btn {
  background: rgba(255, 107, 107, 0.15);
  color: var(--accent);
}

.stop-inline-btn:hover {
  background: rgba(255, 107, 107, 0.25);
}

/* 过渡动画 */
.chat-slide-enter-active,
.chat-slide-leave-active {
  transition: opacity 0.35s ease;
}

.chat-slide-enter-active .chat-panel,
.chat-slide-leave-active .chat-panel {
  transition: transform 0.35s cubic-bezier(0.23, 1, 0.32, 1);
}

.chat-slide-enter-from,
.chat-slide-leave-to {
  opacity: 0;
}

.chat-slide-enter-from .chat-panel,
.chat-slide-leave-to .chat-panel {
  transform: translateX(100%);
}

/* 滚动条 */
.chat-messages::-webkit-scrollbar {
  width: 4px;
}

.chat-messages::-webkit-scrollbar-track {
  background: transparent;
}

.chat-messages::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

/* 移动端 */
@media (max-width: 768px) {
  .chat-panel {
    width: 100%;
    max-width: 100%;
  }

  .chat-overlay {
    background: rgba(0, 0, 0, 0.5);
  }
}
</style>
