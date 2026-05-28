<template>
  <Teleport to="body">
    <Transition name="queue-slide">
      <div v-if="songsStore.queuePanelVisible" class="queue-overlay" @click.self="songsStore.toggleQueuePanel">
        <div class="queue-panel">
          <div class="queue-header">
            <h3>播放队列</h3>
            <span class="queue-count">{{ songsStore.songs.length }} 首</span>
            <button class="close-btn" aria-label="关闭队列" @click="songsStore.toggleQueuePanel">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="queue-body" v-if="songsStore.songs.length > 0">
            <div
              v-for="(song, index) in songsStore.songs"
              :key="song.fingerprint"
              class="queue-item"
              :class="{ 'is-current': song.fingerprint === songsStore.currentSong?.fingerprint }"
              draggable="true"
              @dragstart="onDragStart(index)"
              @dragover.prevent="onDragOver(index)"
              @drop="onDrop(index)"
              @dragend="dragIndex = -1"
            >
              <div class="drag-handle">
                <i class="fa-solid fa-grip-vertical"></i>
              </div>
              <div class="queue-item-info" @click="playSong(song)">
                <div class="queue-item-title">{{ song.title }}</div>
                <div class="queue-item-artist">{{ song.artist }}</div>
              </div>
              <div class="queue-item-actions">
                <button class="queue-action-btn" aria-label="添加到歌单" title="添加到歌单" @click.stop="openPicker(song)">
                  <i class="fa-regular fa-plus"></i>
                </button>
                <button class="queue-action-btn" aria-label="移到下一首" title="移至下一首" @click.stop="songsStore.moveToNext(index)">
                  <i class="fa-solid fa-arrow-up"></i>
                </button>
                <button class="queue-action-btn remove" aria-label="从队列移除" title="从队列移除" @click.stop="songsStore.removeFromQueue(index)">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
          </div>

          <div class="queue-empty" v-else>
            <i class="fa-solid fa-list-music"></i>
            <span>队列为空</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
  <PlaylistPicker :show="showPicker" :song="pickerSong" @close="showPicker = false" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useSongsStore } from '@/store/songs'
import type { Song } from '@/types/song'
import PlaylistPicker from './PlaylistPicker.vue'

const songsStore = useSongsStore()
const dragIndex = ref(-1)
const overIndex = ref(-1)

const showPicker = ref(false)
const pickerSong = ref<Song | null>(null)
const openPicker = (song: Song) => { pickerSong.value = song; showPicker.value = true; }

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song)
}

const onDragStart = (index: number) => {
  dragIndex.value = index
}

const onDragOver = (index: number) => {
  overIndex.value = index
}

const onDrop = (index: number) => {
  if (dragIndex.value >= 0 && dragIndex.value !== index) {
    songsStore.reorderQueue(dragIndex.value, index)
  }
  dragIndex.value = -1
  overIndex.value = -1
}
</script>

<style scoped>
.queue-overlay {
  position: fixed;
  inset: 0;
  z-index: 5000;
  display: flex;
  justify-content: flex-end;
}

.queue-panel {
  width: 380px;
  max-width: 90vw;
  height: 100%;
  background: var(--bg-card);
  backdrop-filter: blur(30px);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  box-shadow: -10px 0 40px rgba(0, 0, 0, 0.5);
}

.queue-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.queue-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.queue-count {
  font-size: 13px;
  color: var(--text-muted);
}

.close-btn {
  margin-left: auto;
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

.queue-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
}

.queue-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 24px;
  cursor: default;
  transition: background 0.2s;
  border-left: 3px solid transparent;
}

.queue-item:hover {
  background: var(--bg-surface);
}

.queue-item.is-current {
  background: rgba(255, 107, 107, 0.08);
  border-left-color: #ff6b6b;
}

.drag-handle {
  color: var(--text-muted);
  cursor: grab;
  font-size: 12px;
  padding: 4px;
}

.drag-handle:active {
  cursor: grabbing;
}

.queue-item-info {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}

.queue-item-title {
  font-size: 14px;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.queue-item.is-current .queue-item-title {
  color: #ff6b6b;
}

.queue-item-artist {
  font-size: 12px;
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.queue-item-actions {
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.queue-item:hover .queue-item-actions {
  opacity: 1;
}

.queue-action-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 12px;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  transition: all 0.2s;
}

.queue-action-btn:hover {
  color: var(--text-primary);
  background: var(--bg-surface);
}

.queue-action-btn.remove:hover {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.15);
}

.queue-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-muted);
}

.queue-empty i {
  font-size: 36px;
}

/* 过渡动画 */
.queue-slide-enter-active,
.queue-slide-leave-active {
  transition: opacity 0.3s ease;
}

.queue-slide-enter-active .queue-panel,
.queue-slide-leave-active .queue-panel {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.queue-slide-enter-from,
.queue-slide-leave-to {
  opacity: 0;
}

.queue-slide-enter-from .queue-panel,
.queue-slide-leave-to .queue-panel {
  transform: translateX(100%);
}
</style>
