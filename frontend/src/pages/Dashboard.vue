<template>
  <BaseLayout>
    <!-- 每日推荐 -->
    <section class="dashboard-section">
      <div class="section-header">
        <h2 class="section-title">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
          每日推荐
        </h2>
        <button class="refresh-btn" @click="refreshRecommend">
          <i class="fa-solid fa-arrows-rotate"></i>
        </button>
      </div>
      <div v-if="recommendSongs.length === 0" class="empty-hint">还没有歌曲，先去上传一些吧</div>
      <div v-else class="recommend-grid">
        <div
          v-for="(song, idx) in recommendSongs"
          :key="song.id"
          class="recommend-card"
          @click="playSong(song)"
        >
          <div class="recommend-cover">
            <i class="fa-solid fa-music"></i>
            <span class="recommend-index">{{ idx + 1 }}</span>
          </div>
          <div class="recommend-info">
            <span class="recommend-title">{{ song.title }}</span>
            <span class="recommend-artist">{{ song.artist }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 最近播放 -->
    <section class="dashboard-section">
      <h2 class="section-title">
        <i class="fa-solid fa-clock-rotate-left"></i>
        最近播放
      </h2>
      <div v-if="recentSongs.length === 0" class="empty-hint">还没有播放记录</div>
      <div v-else class="recent-list">
        <div
          v-for="song in recentSongs"
          :key="song.id"
          class="recent-item"
          @click="playSong(song)"
        >
          <span class="recent-title">{{ song.title }}</span>
          <span class="recent-artist">{{ song.artist }}</span>
        </div>
      </div>
    </section>
  </BaseLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import { getRecentlyPlayed, type RecentSong } from '@/utils/recentlyPlayed';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const songsStore = useSongsStore();
const recentSongs = ref<RecentSong[]>([]);
const recommendSongs = ref<Song[]>([]);

const shuffleArray = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const refreshRecommend = async () => {
  await songsStore.fetchSongs();
  recommendSongs.value = shuffleArray(songsStore.songs).slice(0, 6);
};

onMounted(async () => {
  recentSongs.value = getRecentlyPlayed().slice(0, 8);
  await songsStore.fetchSongs();
  recommendSongs.value = shuffleArray(songsStore.songs).slice(0, 6);
});

const playSong = (song: Song | RecentSong) => {
  songsStore.setCurrentSong(song as Song);
};
</script>

<style scoped>
.dashboard-section {
  margin-bottom: 28px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-title {
  font-size: 18px;
  color: white;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title i {
  font-size: 16px;
  opacity: 0.8;
}

.refresh-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
  transition: all 0.2s;
}

.refresh-btn:hover {
  color: white;
  background-color: rgba(255, 255, 255, 0.15);
}

.empty-hint {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  padding: 16px 0;
}

/* 每日推荐网格 */
.recommend-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.recommend-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: all 0.2s;
  overflow: hidden;
}

.recommend-card:hover {
  background-color: rgba(115, 169, 207, 0.5);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
  transform: translateY(-1px);
}

.recommend-cover {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background-color: rgba(0, 0, 0, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.recommend-cover i {
  font-size: 14px;
  color: rgba(0, 0, 0, 0.35);
}

.recommend-index {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 10px;
  color: rgba(0, 0, 0, 0.3);
  font-weight: 600;
}

.recommend-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
  min-width: 0;
}

.recommend-title {
  color: #000;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.recommend-artist {
  color: rgba(0, 0, 0, 0.45);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 最近播放 */
.recent-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: all 0.2s;
}

.recent-item:hover {
  background-color: rgba(115, 169, 207, 0.5);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
}

.recent-title {
  color: #000;
  font-size: 15px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.recent-artist {
  color: rgba(0, 0, 0, 0.5);
  font-size: 13px;
  white-space: nowrap;
}

@media (orientation: portrait) {
  .recommend-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .recommend-grid {
    grid-template-columns: 1fr;
  }
}
</style>
