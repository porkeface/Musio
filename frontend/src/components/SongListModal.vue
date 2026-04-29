<template>
  <div v-if="isOpen" class="modal-overlay">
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
  </div>
</template>

<script setup lang="ts" name="SongListModal">
import { ref, watch, nextTick } from 'vue';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['update:isOpen', 'confirm']);

const songlistName = ref('');
const inputRef = ref<HTMLInputElement | null>(null);

// 当弹窗打开时，自动聚焦输入框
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
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  transition: all 0.3s ease;
}

.modal-content {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 30px;
  border-radius: 24px;
  width: 380px;
  box-shadow: 0 20px 40px rgba(0,0,0,0.3);
  animation: modal-in 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes modal-in {
  from { transform: scale(0.9) translateY(20px); opacity: 0; }
  to { transform: scale(1) translateY(0); opacity: 1; }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  color: #fff;
  font-weight: 600;
  text-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.close-icon {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-icon:hover { 
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.modal-body { margin-bottom: 30px; }

.input-wrapper {
  position: relative;
  width: 100%;
}

.modal-input {
  width: 100%;
  padding: 12px 16px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  font-size: 1rem;
  color: #fff;
  outline: none;
  transition: all 0.3s;
  box-sizing: border-box;
}

.modal-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.modal-input:focus {
  background: rgba(0, 0, 0, 0.3);
  border-color: rgba(165, 216, 255, 0.5);
  box-shadow: 0 0 0 4px rgba(165, 216, 255, 0.1);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.modal-actions button {
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  border: none;
}

.btn-cancel {
  background-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.8);
}

.btn-cancel:hover { 
  background-color: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.btn-confirm {
  background: linear-gradient(135deg, #4dabf7, #339af0);
  color: white;
  box-shadow: 0 4px 12px rgba(51, 154, 240, 0.3);
}

.btn-confirm:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(51, 154, 240, 0.4);
}

.btn-confirm:active:not(:disabled) {
  transform: translateY(0);
}

.btn-confirm:disabled {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.2);
  cursor: not-allowed;
  box-shadow: none;
}
</style>