<template>
  <BaseLayout :background-color="'rgba(127, 133, 127, 0.4)'" :padding="'10px'">
    <div class="top-bar">
      <button class="back-btn" @click="goBack">
        <i class="fa-solid fa-arrow-left"></i>
      </button>
      <span class="title">⭐ 收藏的音乐</span>
    </div>

    <main class="song-list">
      <div v-if="songs.length === 0" class="empty-tip">
        <i class="fa-regular fa-star"></i>
        <p>还没有收藏的歌曲</p>
        <p class="sub-tip">点击歌曲的星标图标添加收藏</p>
      </div>
      <div v-for="song in songs" :key="song.id" class="song-item" @click="playSong(song)">
        <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
        <div class="controls">
          <button class="favorite-btn" @click.stop="handleToggleLike(song)">
            <i :class="song.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
          </button>
          <button class="favorite-btn is-favorited" @click.stop="handleToggleFavorite(song)">
            <i class="fa-solid fa-star"></i>
          </button>
        </div>
      </div>
    </main>
  </BaseLayout>
</template>

<script setup lang="ts" name="Collection">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const router = useRouter();
const songsStore = useSongsStore();
const songs = ref<Song[]>([]);

onMounted(async () => {
  await songsStore.fetchFavoritedSongs();
  songs.value = songsStore.favoritedSongs;
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const goBack = () => {
  router.back();
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.id);
  // 更新本地状态
  const s = songs.value.find(s => s.id === song.id);
  if (s) s.is_liked = s.is_liked ? 0 : 1;
};

const handleToggleFavorite = async (song: Song) => {
  await songsStore.toggleFavorite(song.id);
  // 从列表中移除
  songs.value = songs.value.filter(s => s.id !== song.id);
};
</script>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.back-btn {
  background: none;
  border: none;
  color: white;
  font-size: 20px;
  cursor: pointer;
  padding: 5px 10px;
}

.title {
  font-size: 20px;
  color: white;
}

.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 100%;
  margin: 0 auto;
  padding: 15px;
  max-height: calc(100vh - 200px);
  overflow-y: auto;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4);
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

.favorite-btn.is-favorited {
  color: #ff4757;
}

.empty-tip {
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
  padding: 40px;
}

.empty-tip i {
  font-size: 48px;
  margin-bottom: 15px;
}

.empty-tip .sub-tip {
  font-size: 14px;
  margin-top: 10px;
  opacity: 0.7;
}
</style>