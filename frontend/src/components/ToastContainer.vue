<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast-item"
          :class="toast.type"
        >
          <i :class="iconMap[toast.type]"></i>
          <span>{{ toast.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useToast } from '@/composables/useToast'

const { toasts } = useToast()

const iconMap = {
  success: 'fa-solid fa-check-circle',
  error: 'fa-solid fa-exclamation-circle',
  info: 'fa-solid fa-info-circle',
}
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}

.toast-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  border-radius: 12px;
  background: rgba(30, 30, 30, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  font-size: 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  pointer-events: auto;
}

.toast-item.success { border-color: rgba(81, 207, 102, 0.4); }
.toast-item.success i { color: #51cf66; }
.toast-item.error { border-color: rgba(255, 107, 107, 0.4); }
.toast-item.error i { color: #ff6b6b; }
.toast-item.info { border-color: rgba(160, 196, 255, 0.4); }
.toast-item.info i { color: #a0c4ff; }

.toast-enter-active { transition: all 0.3s cubic-bezier(0.23, 1, 0.32, 1); }
.toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from { opacity: 0; transform: translateX(100px); }
.toast-leave-to { opacity: 0; transform: translateX(100px); }
</style>
