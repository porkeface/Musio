<template>
  <Teleport to="body">
    <div v-if="isOpen" class="modal-wrapper">
      <!-- 遮罩层 -->
      <Transition name="fade" appear>
        <div class="modal-overlay" @click="cancel"></div>
      </Transition>

      <!-- 弹窗主体 -->
      <Transition name="scale-in" appear>
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>✨ 创建新歌单</h3>
            <button class="close-icon" @click="cancel">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          
          <div class="modal-body">
            <div class="input-wrapper">
              <input
                v-model="songlistName"
                type="text"
                placeholder="请输入歌单名称..."
                class="modal-input"
                @keyup.enter="confirm"
                ref="inputRef"
              />
              <span class="input-focus-line"></span>
            </div>
          </div>

          <div class="modal-actions">
            <button class="btn-cancel" @click="cancel">取消</button>
            <button class="btn-confirm" :disabled="!songlistName.trim()" @click="confirm">确认创建</button>
          </div>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup lang="ts" name="SongListModal">
import { ref, watch, nextTick } from 'vue';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['update:isOpen', 'confirm']);

const songlistName = ref('');
const inputRef = ref<HTMLInputElement | null>(null);

watch(() => props.isOpen, (newVal) => {
  if (newVal) {
    nextTick(() => {
      inputRef.value?.focus();
    });
  }
});

const confirm = () => {
  if (songlistName.value.trim()) {
    emit('confirm', songlistName.value);
    songlistName.value = '';
    emit('update:isOpen', false);
  }
};

const cancel = () => {
  songlistName.value = '';
  emit('update:isOpen', false);
};
</script>

<style scoped>
.modal-wrapper {
  position: fixed;
  inset: 0;
  z-index: 10001; /* 确保在所有层级之上 */
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.modal-overlay {
  position: absolute;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(15px);
  pointer-events: auto;
}

.modal-content {
  position: relative;
  background: rgba(30, 30, 30, 0.8);
  backdrop-filter: blur(30px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  padding: 35px;
  border-radius: 32px;
  width: 90%;
  max-width: 420px;
  box-shadow: 0 40px 100px rgba(0,0,0,0.6);
  pointer-events: auto;
  z-index: 10;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.4rem;
  color: #fff;
  font-weight: 700;
  letter-spacing: 1px;
}

.close-icon {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.3s;
}

.close-icon:hover { 
  background: rgba(255, 255, 255, 0.2);
  transform: rotate(90deg);
}

.modal-body { margin-bottom: 35px; }

.modal-input {
  width: 100%;
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 18px;
  font-size: 1.1rem;
  color: #fff;
  outline: none;
  transition: all 0.3s ease;
  box-sizing: border-box;
}

.modal-input:focus {
  background: rgba(255, 255, 255, 0.1);
  border-color: #ff9b9b;
  box-shadow: 0 0 0 5px rgba(255, 155, 155, 0.15);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 15px;
}

.modal-actions button {
  padding: 14px 32px;
  border-radius: 16px;
  font-weight: 700;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.btn-cancel {
  background-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
}

.btn-cancel:hover {
  background-color: rgba(255, 255, 255, 0.15);
  color: #fff;
}

.btn-confirm {
  background: linear-gradient(135deg, #ff9b9b, #ff6b6b);
  color: white;
  box-shadow: 0 10px 25px rgba(255, 107, 107, 0.3);
}

.btn-confirm:hover:not(:disabled) {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 15px 30px rgba(255, 107, 107, 0.4);
}

.btn-confirm:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 动画效果 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.4s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.scale-in-enter-active, .scale-in-leave-active { 
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); 
}
.scale-in-enter-from, .scale-in-leave-to { 
  transform: scale(0.85) translateY(20px); 
  opacity: 0; 
}
</style>