<template>
  <section class="dashboard-section">
    <div class="section-header">
      <h2 class="section-title">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        每日推荐
      </h2>
      <button class="refresh-btn" :class="{ spinning: refreshing }" @click="refreshRecommend">
        <i class="fa-solid fa-arrows-rotate"></i>
      </button>
    </div>
    <div v-if="recommendSongs.length === 0" class="empty-hint">还没有歌曲，先去上传一些吧</div>
    <Transition name="fade-grid" mode="out-in" v-else>
      <div class="recommend-grid" :key="gridKey">
        <div
          v-for="(song, idx) in recommendSongs"
          :key="song.fingerprint"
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
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const songsStore = useSongsStore();
const recommendSongs = ref<Song[]>([]);
const refreshing = ref(false);
const gridKey = ref(0);

// 伪随机数种子，每次刷新时变化
let currentSeed = Date.now();

const dateSeed = (): number => {
  let x = currentSeed;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return (x & 0x7fffffff) / 0x7fffffff;
};

const seededShuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  let seed = dateSeed();
  for (let i = a.length - 1; i > 0; i--) {
    seed = ((seed * 9301 + 49297) % 233280) / 233280;
    const j = Math.floor(seed * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const getRecommendCount = (total: number) => {
  if (total <= 2) return total;
  if (total <= 6) return Math.max(2, total - 2);
  return 6;
};

const refreshRecommend = async () => {
  refreshing.value = true;
  currentSeed = Date.now();
  await songsStore.fetchSongs();
  const count = getRecommendCount(songsStore.songs.length);
  recommendSongs.value = seededShuffle(songsStore.songs).slice(0, count);
  gridKey.value++;
  setTimeout(() => { refreshing.value = false; }, 600);
};

onMounted(async () => {
  if (songsStore.songs.length === 0) {
    await songsStore.fetchSongs();
  }
  const count = getRecommendCount(songsStore.songs.length);
  recommendSongs.value = seededShuffle(songsStore.songs).slice(0, count);
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};
</script>

<style scoped>
.dashboard-section {
  margin-bottom: 28px;
  width: 100%;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 0 4px;
}

.section-title {
  font-size: 18px;
  color: var(--text-primary);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.section-title i {
  font-size: 18px;
  color: #a5d8ff;
}

.refresh-btn {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 10px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(4px);
}

.refresh-btn:hover {
  color: white;
  background-color: rgba(255, 255, 255, 0.2);
  transform: rotate(180deg);
}

.refresh-btn.spinning {
  pointer-events: none;
}

.refresh-btn.spinning i {
  animation: spin 0.6s linear;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-hint {
  color: var(--text-secondary);
  font-size: 14px;
  padding: 30px 0;
  text-align: center;
  background: var(--bg-surface);
  border-radius: 12px;
  border: 1px dashed var(--border);
}

.recommend-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  width: 100%;
}

.recommend-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--bg-surface);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  position: relative;
}

.recommend-card:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(255, 255, 255, 0.15);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
  transform: translateY(-2px);
}

.recommend-cover {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.05));
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}

.recommend-cover i {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
}

.recommend-index {
  position: absolute;
  top: 4px;
  left: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  font-weight: 700;
  font-family: monospace;
}

.recommend-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow: hidden;
  flex: 1;
  min-width: 0;
}

.recommend-title {
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.recommend-artist {
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 1024px) {
  .recommend-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .recommend-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.fade-grid-enter-active,
.fade-grid-leave-active {
  transition: opacity 0.3s ease;
}

.fade-grid-enter-from,
.fade-grid-leave-to {
  opacity: 0;
}
</style>
