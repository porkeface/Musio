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
  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  transition: all 0.3s ease;
}

.modal-content {
  background: white;
  padding: 24px;
  border-radius: 16px;
  width: 340px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
  animation: modal-in 0.3s ease-out;
}

@keyframes modal-in {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.2rem;
  color: #333;
}

.close-icon {
  background: none;
  border: none;
  font-size: 1.2rem;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;
}

.close-icon:hover { color: #666; }

.modal-body { margin-bottom: 24px; }

.input-wrapper {
  position: relative;
  width: 100%;
}

.modal-input {
  width: 100%;
  padding: 10px 0;
  border: none;
  border-bottom: 2px solid #eee;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.3s;
}

.input-focus-line {
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 2px;
  background-color: #4CAF50;
  transition: all 0.3s ease;
  transform: translateX(-50%);
}

.modal-input:focus ~ .input-focus-line {
  width: 100%;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.modal-actions button {
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-cancel {
  background-color: #f5f5f5;
  color: #666;
}

.btn-cancel:hover { background-color: #e8e8e8; }

.btn-confirm {
  background-color: #4CAF50;
  color: white;
}

.btn-confirm:hover:not(:disabled) {
  background-color: #45a049;
  transform: translateY(-1px);
}

.btn-confirm:disabled {
  background-color: #c8e6c9;
  cursor: not-allowed;
}
</style>