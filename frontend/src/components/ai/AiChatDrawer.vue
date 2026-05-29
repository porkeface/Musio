<template>
  <Teleport to="body">
    <Transition name="chat-slide">
      <div v-if="songsStore.aiChatVisible" class="chat-overlay" @click.self="songsStore.toggleAiChat">
        <div class="chat-panel">
          <!-- 头部 -->
          <div class="chat-header">
            <div class="chat-title">
              <i class="fas fa-robot"></i>
              <span>AI 音乐助手</span>
            </div>
            <div class="chat-actions">
              <button class="chat-action-btn" @click="clearChat" title="清空对话">
                <i class="fas fa-trash-alt"></i>
              </button>
              <button class="chat-action-btn" @click="songsStore.toggleAiChat" title="关闭">
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>

          <!-- 消息列表 -->
          <div class="chat-messages" ref="messagesContainer">
            <!-- 空状态 -->
            <div v-if="messages.length === 0" class="chat-welcome">
              <div class="welcome-icon">
                <i class="fas fa-headphones"></i>
              </div>
              <p class="welcome-title">你好！我是你的 AI 音乐助手</p>
              <p class="welcome-sub">可以问我关于音乐的任何问题</p>
              <div class="suggested-prompts">
                <button
                  v-for="prompt in suggestedPrompts"
                  :key="prompt"
                  class="prompt-chip"
                  @click="handleSend(prompt)"
                >
                  {{ prompt }}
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
              <div class="message-avatar">
                <i :class="msg.role === 'user' ? 'fas fa-user' : 'fas fa-robot'"></i>
              </div>
              <div class="message-bubble">
                <div class="message-content" v-html="renderMarkdown(msg.content)"></div>
              </div>
            </div>

            <!-- 流式加载指示器 -->
            <div
              v-if="isStreaming && lastMessageEmpty"
              class="chat-message assistant"
            >
              <div class="message-avatar">
                <i class="fas fa-robot"></i>
              </div>
              <div class="message-bubble">
                <div class="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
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
            <input
              v-model="inputText"
              @keydown.enter.prevent="handleSend()"
              placeholder="问我关于音乐的问题..."
              :disabled="isStreaming"
              class="chat-input"
            />
            <button
              @click="handleSend()"
              :disabled="!inputText.trim() || isStreaming"
              class="send-btn"
              aria-label="发送"
            >
              <i class="fas fa-paper-plane"></i>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useSongsStore } from '@/store/songs'
import { useAiChat } from '@/composables/useAiChat'

const songsStore = useSongsStore()
const { messages, isStreaming, error, sendMessage, clearChat } = useAiChat()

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
</script>

<style scoped>
.chat-overlay {
  position: fixed;
  inset: 0;
  z-index: 6000;
  display: flex;
  justify-content: flex-end;
}

.chat-panel {
  width: 420px;
  max-width: 90vw;
  height: 100%;
  background: var(--bg-card);
  backdrop-filter: blur(30px);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  box-shadow: -10px 0 40px rgba(0, 0, 0, 0.5);
}

/* 头部 */
.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.chat-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.chat-title i {
  color: var(--accent);
  font-size: 18px;
}

.chat-actions {
  display: flex;
  gap: 4px;
}

.chat-action-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 14px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.2s;
}

.chat-action-btn:hover {
  color: var(--text-primary);
  background: var(--bg-surface);
}

/* 消息列表 */
.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
}

/* 欢迎状态 */
.chat-welcome {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  text-align: center;
}

.welcome-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--accent-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}

.welcome-icon i {
  font-size: 28px;
  color: var(--accent);
}

.welcome-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.welcome-sub {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 16px;
}

.suggested-prompts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.prompt-chip {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  font-size: 12px;
  padding: 8px 14px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s;
}

.prompt-chip:hover {
  color: var(--text-primary);
  border-color: var(--accent);
  background: var(--accent-bg);
}

/* 消息气泡 */
.chat-message {
  display: flex;
  gap: 10px;
  max-width: 90%;
}

.chat-message.user {
  align-self: flex-end;
  flex-direction: row-reverse;
}

.chat-message.assistant {
  align-self: flex-start;
}

.message-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 14px;
}

.chat-message.user .message-avatar {
  background: var(--accent-bg);
  color: var(--accent);
}

.chat-message.assistant .message-avatar {
  background: var(--bg-surface);
  color: var(--text-secondary);
}

.message-bubble {
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}

.chat-message.user .message-bubble {
  background: var(--accent);
  color: #fff;
  border-bottom-right-radius: 4px;
}

.chat-message.assistant .message-bubble {
  background: var(--bg-surface);
  color: var(--text-primary);
  border-bottom-left-radius: 4px;
}

.message-content :deep(strong) {
  font-weight: 600;
}

.message-content :deep(em) {
  font-style: italic;
}

.message-content :deep(h2) {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 12px 0 6px;
}

.message-content :deep(h3) {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 10px 0 4px;
}

.message-content :deep(h4) {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 8px 0 4px;
}

.message-content :deep(ul) {
  margin: 4px 0;
  padding-left: 20px;
}

.message-content :deep(li) {
  margin: 2px 0;
}

.message-content :deep(hr) {
  border: none;
  border-top: 1px solid var(--border);
  margin: 8px 0;
}

.message-content :deep(pre) {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 8px;
  padding: 10px 12px;
  overflow-x: auto;
  font-size: 13px;
  margin: 6px 0;
}

.message-content :deep(.inline-code) {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 13px;
}

/* 打字指示器 */
.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 4px 0;
}

.typing-indicator span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--text-muted);
  animation: typing-bounce 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing-bounce {
  0%,
  80%,
  100% {
    transform: scale(0.6);
    opacity: 0.4;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

/* 错误提示 */
.chat-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(255, 107, 107, 0.1);
  color: #ff6b6b;
  font-size: 13px;
  align-self: center;
}

/* 输入区域 */
.chat-input-area {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}

.chat-input {
  flex: 1;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 24px;
  padding: 10px 16px;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
  transition: border-color 0.2s;
}

.chat-input::placeholder {
  color: var(--text-muted);
}

.chat-input:focus {
  border-color: var(--accent);
}

.chat-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--accent);
  border: none;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  flex-shrink: 0;
}

.send-btn:hover:not(:disabled) {
  background: var(--accent-hover);
  transform: scale(1.05);
}

.send-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 过渡动画 */
.chat-slide-enter-active,
.chat-slide-leave-active {
  transition: opacity 0.3s ease;
}

.chat-slide-enter-active .chat-panel,
.chat-slide-leave-active .chat-panel {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.chat-slide-enter-from,
.chat-slide-leave-to {
  opacity: 0;
}

.chat-slide-enter-from .chat-panel,
.chat-slide-leave-to .chat-panel {
  transform: translateX(100%);
}

/* 移动端 */
@media (max-width: 768px) {
  .chat-panel {
    width: 100%;
    max-width: 100%;
  }
}
</style>
