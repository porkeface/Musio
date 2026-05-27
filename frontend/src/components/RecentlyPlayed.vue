<template>
  <section class="dashboard-section">
    <h2 class="section-title">
      <i class="fa-solid fa-clock-rotate-left"></i>
      最近播放
    </h2>
    <div v-if="recentSongs.length === 0" class="empty-hint">还没有播放记录</div>
    <div v-else class="recent-list">
      <div
        v-for="song in recentSongs"
        :key="song.fingerprint"
        class="recent-item"
        @click="playSong(song)"
      >
        <span class="recent-title">{{ song.title }}</span>
        <span class="recent-artist">{{ song.artist }}</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import { getRecentlyPlayed, type RecentSong } from '@/utils/recentlyPlayed';
import type { Song } from '@/types/song';

const songsStore = useSongsStore();
const recentSongs = ref<RecentSong[]>([]);

onMounted(() => {
  recentSongs.value = getRecentlyPlayed().slice(0, 8);
});

const playSong = (song: RecentSong) => {
  const fullSong: Song = {
    ...song,
    album: null,
    size: null,
    format: song.format || null,
    created_at: new Date(song.playedAt).toISOString(),
  };
  songsStore.setCurrentSong(fullSong);
};
</script>

<style scoped>
.dashboard-section {
  margin-bottom: 28px;
  width: 100%;
}

.section-title {
  font-size: 18px;
  color: white;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0 4px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.section-title i {
  font-size: 18px;
  color: #ff9b9b;
}

.empty-hint {
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  padding: 30px 0;
  text-align: center;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  border: 1px dashed rgba(255, 255, 255, 0.1);
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.recent-item:hover {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.25);
  box-shadow: 0 6px 15px rgba(0, 0, 0, 0.15);
  transform: translateX(4px);
}

.recent-title {
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
}

.recent-artist {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 30%;
}
</style>
