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
  width: 30vw;
  margin: 0 auto;
  padding: 15px 25px;
  height: calc(100vh - 180px);
  overflow-y: auto;
  background: transparent;

  /* 统一滚动条风格 */
  --scrollbar-track-color: transparent;
  --scrollbar-thumb-color: rgba(255, 255, 255, 0.1);
}

.song-list::-webkit-scrollbar {
  width: 5px;
}

.song-list::-webkit-scrollbar-track {
  background: var(--scrollbar-track-color);
}

.song-list::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb-color);
  border-radius: 10px;
}

.song-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(5px);
  padding: 12px 20px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.song-item:hover {
  background-color: rgba(255, 255, 255, 0.15);
  transform: translateX(4px);
  border-color: rgba(255, 255, 255, 0.1);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.song-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.5px;
}

.controls {
  display: flex;
  gap: 10px;
}

.favorite-btn {
  background: rgba(255, 255, 255, 0.05);
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.favorite-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  transform: scale(1.1);
}

.favorite-btn.is-liked {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.1);
}

/* 弹窗样式调整为统一风格 */
.modal-content {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(25px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  padding: 30px;
  border-radius: 24px;
  width: 340px;
  color: #fff;
}

.modal-header h3 { color: #fff; }

.playlist-item {
  padding: 14px;
  border-radius: 12px;
  background-color: rgba(255, 255, 255, 0.1);
  color: #fff;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.playlist-item:hover {
  background-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}
</style>