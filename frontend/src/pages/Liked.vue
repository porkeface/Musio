<template>
  <BaseLayout body-width="1000px" body-padding="20px">
    <!-- 1. 顶部氛围区 -->
    <div class="liked-hero">
      <div class="hero-main">
        <div class="heart-box">
          <i class="fa-solid fa-heart"></i>
        </div>
        <div class="hero-text">
          <h1 class="main-title">我喜欢的音乐</h1>
          <div class="stats">
            <span class="username">Musio User</span>
            <span class="dot">·</span>
            <span class="count">{{ songs.length }} 首歌曲</span>
          </div>
        </div>
      </div>
      <div class="hero-actions">
        <button class="play-all-btn" @click="playAll">
          <i class="fa-solid fa-play"></i>
          播放全部
        </button>
      </div>
    </div>

    <!-- 2. 列表区域（带固定表头和独立滚动） -->
    <div class="song-list-wrapper">
      <div v-if="songs.length > 0" class="list-header">
        <span class="col-idx">#</span>
        <span class="col-title">标题</span>
        <span class="col-artist">歌手</span>
        <span class="col-action">操作</span>
      </div>

      <main class="song-list-container">
        <div v-if="songs.length === 0" class="empty-tip">
          <i class="fa-regular fa-heart"></i>
          <p>还没有喜欢的歌曲</p>
          <p class="sub-tip">点击歌曲的心形图标，收集你的心动旋律</p>
        </div>

        <div v-else class="song-list">
          <div 
            v-for="(song, index) in songs" 
            :key="song.fingerprint"
            class="song-row"
            :class="{ 'is-playing': songsStore.currentSong?.fingerprint === song.fingerprint }"
            @click="playSong(song)"
          >
            <div class="col-idx">{{ (index + 1).toString().padStart(2, '0') }}</div>
            <div class="col-title">
              <span class="song-name">{{ song.title }}</span>
              <span v-if="songsStore.currentSong?.fingerprint === song.fingerprint" class="playing-gif">
                <i></i><i></i><i></i>
              </span>
            </div>
            <div class="col-artist">{{ song.artist }}</div>
            <div class="col-action">
              <button class="favorite-btn active" @click.stop="handleToggleLike(song)">
                <i class="fa-solid fa-heart"></i>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  </BaseLayout>
</template>

<script setup lang="ts" name="Liked">
import { ref, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const songsStore = useSongsStore();
const songs = ref<Song[]>([]);

onMounted(async () => {
  await songsStore.fetchLikedSongs();
  songs.value = songsStore.likedSongs;
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const playAll = () => {
  if (songs.value.length > 0) {
    playSong(songs.value[0]);
  }
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.fingerprint);
  songs.value = songs.value.filter(s => s.fingerprint !== song.fingerprint);
};
</script>

<style scoped>
.liked-hero {
  padding: 20px 24px 20px;
  background: linear-gradient(to bottom, rgba(255, 107, 107, 0.1) 0%, transparent 100%);
  border-radius: 20px 20px 0 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  box-sizing: border-box;
}

.hero-main {
  display: flex;
  align-items: center;
  gap: 20px;
}

.heart-box {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5253 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(238, 82, 83, 0.2);
  flex-shrink: 0;
}

.heart-box i { font-size: 28px; color: white; }

.hero-text { display: flex; flex-direction: column; gap: 2px; }
.main-title { font-size: 22px; font-weight: 800; color: white; margin: 0; }
.stats { display: flex; align-items: center; gap: 8px; font-size: 12px; color: rgba(255, 255, 255, 0.5); }

.play-all-btn {
  padding: 8px 20px;
  background: #ff6b6b;
  border: none;
  border-radius: 20px;
  color: white;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.play-all-btn:hover { transform: translateY(-2px); background: #ff7675; }

/* 列表包装器 */
.song-list-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  padding: 0 10px;
  box-sizing: border-box;
}

.list-header {
  display: flex;
  padding: 15px 24px;
  color: rgba(255, 255, 255, 0.3);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

/* 独立滚动的列表容器 */
.song-list-container {
  max-height: calc(100vh - 280px); /* 动态计算高度，为控制条留出空间 */
  overflow-y: auto;
  padding-right: 4px;
}

/* 自定义滚动条风格 */
.song-list-container::-webkit-scrollbar {
  width: 4px;
}
.song-list-container::-webkit-scrollbar-track {
  background: transparent;
}
.song-list-container::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}
.song-list-container::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

.song-list {
  display: flex;
  flex-direction: column;
  padding: 10px 0;
}

.song-row {
  display: flex;
  align-items: center;
  padding: 12px 24px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  color: rgba(255, 255, 255, 0.6);
}

.song-row:hover {
  background: rgba(255, 255, 255, 0.08);
  color: white;
}

.song-row.is-playing {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.05);
}

.col-idx { width: 40px; font-family: monospace; font-size: 13px; opacity: 0.4; }
.col-title { 
  flex: 2; 
  display: flex; 
  align-items: center; 
  gap: 15px; 
  font-weight: 600; 
  min-width: 0; 
}
.song-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}
.col-artist { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14px; }
.col-action { width: 60px; display: flex; justify-content: flex-end; }

.playing-gif {
  display: flex; align-items: flex-end; gap: 2px; height: 12px;
}
.playing-gif i {
  width: 2px; background: #ff6b6b; animation: equalize 0.8s infinite;
}
@keyframes equalize { 0% { height: 3px; } 50% { height: 12px; } 100% { height: 3px; } }

.favorite-btn {
  background: none; border: none; color: #ff6b6b; font-size: 18px; cursor: pointer;
}

.empty-tip { padding: 100px 0; text-align: center; color: rgba(255, 255, 255, 0.2); }

@media (max-width: 768px) {
  .liked-hero { padding: 20px; }
  .col-artist { display: none; }
}
</style>
