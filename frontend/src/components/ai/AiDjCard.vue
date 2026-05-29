<template>
  <Transition name="dj-fade">
    <div v-if="songsStore.djVisible && songsStore.djCommentary" class="dj-card">
      <div class="dj-card-content">
        <div class="dj-avatar">
          <i class="fas fa-microphone-alt"></i>
        </div>
        <div class="dj-text">
          <div class="dj-label">AI DJ</div>
          <div class="dj-commentary">{{ songsStore.djCommentary }}</div>
        </div>
        <button class="dj-close" @click="songsStore.djVisible = false">
          <i class="fas fa-times"></i>
        </button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useSongsStore } from '@/store/songs'

const songsStore = useSongsStore()

// 自动消失定时器
let hideTimer: ReturnType<typeof setTimeout> | null = null

// 监听 DJ 解说显示，设置自动消失
watch(() => songsStore.djVisible, (visible) => {
  if (hideTimer) clearTimeout(hideTimer)
  if (visible) {
    hideTimer = setTimeout(() => {
      songsStore.djVisible = false
    }, 8000)  // 8 秒后自动消失
  }
})
</script>

<style scoped>
.dj-card {
  position: fixed;
  bottom: 90px;  /* 在播放器栏上方 */
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 600px;
  z-index: 4500;  /* 高于内容区，低于播放器栏 */
  pointer-events: auto;
}

.dj-card-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  background: var(--bg-card);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 14px 18px;
  box-shadow: var(--shadow);
}

.dj-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--accent-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  font-size: 16px;
  flex-shrink: 0;
}

.dj-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--accent);
  margin-bottom: 4px;
}

.dj-commentary {
  font-size: 14px;
  color: var(--text-primary);
  line-height: 1.5;
}

.dj-close {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  font-size: 12px;
  flex-shrink: 0;
}

.dj-close:hover {
  color: var(--text-primary);
}

/* 过渡动画 */
.dj-fade-enter-active {
  transition: all 0.4s cubic-bezier(0.23, 1, 0.32, 1);
}
.dj-fade-leave-active {
  transition: all 0.3s ease;
}
.dj-fade-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}
.dj-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

@media (max-width: 768px) {
  .dj-card {
    width: 95%;
    bottom: 80px;
  }
}
</style>
