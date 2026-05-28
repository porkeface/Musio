<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="visible" class="help-overlay" @click="visible = false">
        <div class="help-panel" @click.stop>
          <div class="help-header">
            <h3>快捷键</h3>
            <button class="close-btn" aria-label="关闭帮助" @click="visible = false">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="help-body">
            <div class="shortcut-row" v-for="item in shortcuts" :key="item.key">
              <kbd>{{ item.key }}</kbd>
              <span>{{ item.desc }}</span>
            </div>
          </div>
          <div class="help-footer">按 <kbd>?</kbd> 或 <kbd>Esc</kbd> 关闭</div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const visible = ref(false)

const shortcuts = [
  { key: 'Space', desc: '播放 / 暂停' },
  { key: '←', desc: '快退 5 秒' },
  { key: '→', desc: '快进 5 秒' },
  { key: '↑', desc: '音量增大' },
  { key: '↓', desc: '音量减小' },
  { key: 'N', desc: '下一首' },
  { key: 'P', desc: '上一首' },
  { key: 'L', desc: '切换喜欢' },
  { key: 'S', desc: '切换播放模式' },
  { key: 'M', desc: '静音 / 取消静音' },
  { key: 'Esc', desc: '关闭弹窗' },
  { key: '?', desc: '显示 / 隐藏此帮助' },
]

const toggle = () => { visible.value = !visible.value }

onMounted(() => {
  window.addEventListener('musio:toggle-help', toggle)
})

onUnmounted(() => {
  window.removeEventListener('musio:toggle-help', toggle)
})
</script>

<style scoped>
.help-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.help-panel {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px 32px;
  min-width: 320px;
  color: var(--text-primary);
  box-shadow: var(--shadow-lg);
}

.help-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.help-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.close-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 18px;
  cursor: pointer;
  transition: color 0.2s;
}

.close-btn:hover {
  color: var(--text-primary);
}

.help-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.shortcut-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.shortcut-row kbd {
  min-width: 60px;
  text-align: center;
}

.shortcut-row span {
  color: var(--text-secondary);
  font-size: 14px;
}

kbd {
  display: inline-block;
  padding: 3px 8px;
  font-size: 12px;
  font-family: monospace;
  color: var(--text-primary);
  background: var(--bg-surface);
  border: 1px solid var(--border-strong);
  border-radius: 6px;
}

.help-footer {
  margin-top: 20px;
  text-align: center;
  font-size: 12px;
  color: var(--text-muted);
}

.help-footer kbd {
  font-size: 11px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
