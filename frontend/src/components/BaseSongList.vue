<template>
  <main class="song-list">
    <div v-if="showPlaceholder && songs.length === 0" class="song-item">暂无歌曲</div>
    <div v-for="song in songs" :key="song.id" class="song-item" @click="handleItemClick($event, song)">
      <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
      <div class="controls">
        <slot name="controls" :song="song">
          <!-- 默认controls内容 -->
          <button class="favorite-btn" :class="{ 'is-liked': song.is_liked }" @click.stop="handleToggleLike(song)">
            <i :class="song.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
          </button>
          <button class="favorite-btn" :class="{ 'is-favorited': song.is_favorited }" @click.stop="handleToggleFavorite(song)">
            <i :class="song.is_favorited ? 'fa-solid fa-star' : 'fa-regular fa-star'"></i>
          </button>
          <button class="favorite-btn" @click.stop="showPlaylistPicker(song)">
            <i class="fa-regular fa-plus"></i>
          </button>
        </slot>
      </div>
    </div>

    <!-- 歌单选择弹窗 -->
    <div v-if="showPlaylistModal" class="modal-overlay" @click="showPlaylistModal = false">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>添加到歌单</h3>
          <button class="close-icon" @click="showPlaylistModal = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body">
          <div v-if="songlists.length === 0" class="empty-tip">暂无歌单，请先创建歌单</div>
          <div v-else class="playlist-list">
            <div v-for="list in songlists" :key="list.id" class="playlist-item" @click="addToPlaylist(list.id)">
              {{ list.name }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import { useSonglistsStore } from '@/store/songlists';
import type { Song } from '@/types/song';

interface Props {
  showPlaceholder?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showPlaceholder: true
});

const songsStore = useSongsStore();
const songlistsStore = useSonglistsStore();

const songs = computed(() => songsStore.songs);
const songlists = computed(() => songlistsStore.songlists);

const showPlaylistModal = ref(false);
const selectedSong = ref<Song | null>(null);

onMounted(() => {
  songsStore.fetchSongs();
  songlistsStore.fetchSonglists();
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

// 切换喜欢状态
const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.id);
};

// 切换收藏状态
const handleToggleFavorite = async (song: Song) => {
  await songsStore.toggleFavorite(song.id);
};

// 显示歌单选择器
const showPlaylistPicker = (song: Song) => {
  selectedSong.value = song;
  showPlaylistModal.value = true;
};

// 添加到选中的歌单
const addToPlaylist = async (playlistId: string) => {
  if (selectedSong.value) {
    const success = await songlistsStore.addSongToPlaylist(playlistId, selectedSong.value.id);
    if (success) {
      alert(`已添加到歌单`);
    } else {
      alert(`添加失败`);
    }
  }
  showPlaylistModal.value = false;
  selectedSong.value = null;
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

.favorite-btn.is-liked,
.favorite-btn.is-favorited {
  color: #ff4757;
}

/* 弹窗样式 */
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
}

.modal-content {
  background: white;
  padding: 24px;
  border-radius: 16px;
  width: 300px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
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
}

.playlist-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.playlist-item {
  padding: 12px;
  border-radius: 8px;
  background-color: #f5f5f5;
  cursor: pointer;
  transition: background-color 0.2s;
}

.playlist-item:hover {
  background-color: #e8e8e8;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 20px;
}
</style>