<template>
  <BaseLayout body-width="fit-content" body-padding="25px 5px">
    <!-- <div class="top-bar">
      <button class="back-btn" @click="goBack">
        <i class="fa-solid fa-arrow-left"></i>
      </button>
      <span class="title">❤️ 喜欢的音乐</span>
    </div> -->

    <main class="song-list">
      <div v-if="songs.length === 0" class="empty-tip">
        <i class="fa-regular fa-heart"></i>
        <p>还没有喜欢的歌曲</p>
        <p class="sub-tip">点击歌曲的心形图标添加喜欢的歌曲</p>
      </div>
      <div v-for="song in songs" :key="song.id" class="song-item" @click="playSong(song)">
        <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
        <div class="controls">
          <button class="favorite-btn is-liked" @click.stop="handleToggleLike(song)">
            <i class="fa-solid fa-heart"></i>
          </button>
        </div>
      </div>
    </main>
  </BaseLayout>
</template>

<script setup lang="ts" name="Liked">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const router = useRouter();
const songsStore = useSongsStore();
const songs = ref<Song[]>([]);

onMounted(async () => {
  await songsStore.fetchLikedSongs();
  songs.value = songsStore.likedSongs;
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const goBack = () => {
  router.back();
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.id);
  // 从列表中移除
  songs.value = songs.value.filter(s => s.id !== song.id);
};
</script>

<style scoped>
/* 1. 统一基准宽度：视口宽度的 70% */
.top-bar {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding: 0 10px;
  width: 70vw; /* 占据视口 70% */
  box-sizing: border-box;
}

.back-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.title {
  font-size: 18px;
  color: white;
  font-weight: 600;
}

.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 30vw; /* 占据视口 70% */
  padding: 15px 25px; 
  max-height: calc(100vh - 180px);
  overflow-y: auto;
  overflow-x: hidden;
  background: transparent;
  box-sizing: border-box;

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
  transition: all 0.3s ease;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.05);
  width: 100%;
  box-sizing: border-box;
}

.song-item:hover {
  background-color: rgba(255, 255, 255, 0.15);
  transform: translateX(4px);
}

.song-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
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
  color: #ff6b6b;
}

.empty-tip {
  text-align: center;
  color: rgba(255, 255, 255, 0.5);
  padding: 60px 20px;
  width: 70vw; /* 占据视口 70% */
  box-sizing: border-box;
}
</style>
