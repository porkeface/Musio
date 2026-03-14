<template>
  <main class="song-list">
    <div v-if="showPlaceholder" class="song-item">歌曲列表组件开发中...</div>
    <div v-for="song in songs" :key="song.id" class="song-item" @click="handleItemClick($event, song)">
      <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
      <div class="controls">
        <slot name="controls" :song="song">
          <!-- 默认controls内容 -->
          <button class="favorite-btn">
            <i class="fa-regular fa-heart"></i>
          </button>
          <button class="favorite-btn">
            <i class="fa-regular fa-plus"></i>
          </button>
        </slot>
      </div>
    </div>
  </main>
</template>

<script lang="ts" setup>
import { onMounted, computed } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

interface Props {
  showPlaceholder?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showPlaceholder: true
});

const songsStore = useSongsStore();
const songs = computed(() => songsStore.songs);

onMounted(() => {
  songsStore.fetchSongs();
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const handleItemClick = (event: MouseEvent, song: Song) => {
  const songControls = (event.target as HTMLElement).closest('.controls');
  if (!songControls) {
    playSong(song);
  }
};

defineExpose({
  songs,
  playSong,
  handleItemClick
});
</script>

<style scoped>
.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 25%;
  margin: 0 auto;
  padding: 15px;
  height: calc(100vh - 200px);
  overflow-y: auto;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4);

  /* 定义滚动条颜色变量 */
  --scrollbar-track-color: #f1f1f1;
  --scrollbar-thumb-color: #888;
  --scrollbar-thumb-hover: #555;
}

.song-list::-webkit-scrollbar {
  width: 6px;
}

.song-list::-webkit-scrollbar-track {
  background: var(--scrollbar-track-color);
  border-radius: 4px;
}

.song-list::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb-color);
  border-radius: 4px;
}

.song-list::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover);
}

/* 暗色主题样式 */
.dark-scroll {
  --scrollbar-track-color: #333;
  --scrollbar-thumb-color: #bbb;
  --scrollbar-thumb-hover: #ddd;
}

.song-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgba(255, 255, 255, 0.5);
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  color: #000;
}

.song-item:hover {
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7);
  background-color: rgba(115, 169, 207, 0.6);
}

.song-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  width: auto;
  font-size: 16px;
}

.controls {
  display: flex;
  gap: 8px;
}

.favorite-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: #666;
  transition: color 0.2s;
}

.favorite-btn:hover {
  color: #ff4757;
}
</style>