<template>
  <div v-if="isOpen" class="modal-overlay">
    <div class="modal-content">
      <h3>创建新歌单</h3>
      <input
        v-model="songlistName"
        type="text"
        placeholder="请输入歌单名称"
        class="modal-input"
        @keyup.enter="confirm"
      />
      <div class="modal-actions">
        <button @click="confirm">确认</button>
        <button @click="cancel">取消</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="SonglistModal">
import { ref, defineEmits, defineProps } from 'vue';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits(['update:isOpen', 'confirm']);

const songlistName = ref('');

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
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background-color: white;
  padding: 20px;
  border-radius: 10px;
  width: 300px;
  text-align: center;
}

.modal-input {
  width: 80%;
  padding: 8px;
  margin: 10px 0;
  border: 1px solid #ccc;
  border-radius: 5px;
}

.modal-actions button {
  padding: 8px 16px;
  margin: 0 5px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.modal-actions button:first-child {
  background-color: #4CAF50;
  color: white;
}

.modal-actions button:last-child {
  background-color: #f44336;
  color: white;
}
</style>