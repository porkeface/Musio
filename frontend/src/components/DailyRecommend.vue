<template>
  <section class="dashboard-section">
    <div class="section-header">
      <h2 class="section-title">
        <i class="fa-solid fa-wand-magic-sparkles"></i>
        每日推荐
      </h2>
      <button class="refresh-btn" aria-label="刷新推荐" @click="refreshRecommend">
        <i class="fa-solid fa-arrows-rotate"></i>
      </button>
    </div>
    <div v-if="songsStore.songs.length === 0 && songsStore.loading" class="empty-hint"><i class="fa-solid fa-spinner fa-spin"></i></div>
    <div v-else-if="recommendSongs.length === 0" class="empty-hint">还没有歌曲，先去上传一些吧</div>
    <div v-else class="recommend-grid" :key="gridKey">
      <div
        v-for="(song, idx) in recommendSongs"
        :key="song.fingerprint"
        class="recommend-card"
        @click="playSong(song)"
      >
        <div class="recommend-cover" :style="getCoverStyle(song)">
          <i v-if="!coverMap[song.fingerprint]" class="fa-solid fa-music"></i>
          <span class="recommend-index">{{ idx + 1 }}</span>
        </div>
        <div class="recommend-info">
          <span class="recommend-title">{{ song.title }}</span>
          <span class="recommend-artist">{{ song.artist }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import { hashString } from '@/utils/hashString';
import { useCoverMap } from '@/composables/useCoverMap';

const songsStore = useSongsStore();
const shuffleKey = ref(0);

const shuffleArray = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const getRecommendCount = (total: number) => {
  if (total <= 2) return total;
  if (total <= 6) return Math.max(2, total - 2);
  return 6;
};

const recommendSongs = computed(() => {
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  shuffleKey.value; // 依赖变化时重新计算
  const songs = songsStore.songs;
  if (songs.length === 0) return [];
  const count = getRecommendCount(songs.length);
  return shuffleArray(songs).slice(0, count);
});

const { coverMap } = useCoverMap(computed(() => songsStore.songs));

const getCoverStyle = (song: Song) => {
  const url = coverMap.value[song.fingerprint];
  if (url) {
    return { backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const colors = [['#ff9a9e', '#fecfef'], ['#a1c4fd', '#c2e9fb'], ['#84fab0', '#8fd3f4']];
  const idx = hashString(song.fingerprint) % colors.length;
  return { background: `linear-gradient(135deg, ${colors[idx][0]}, ${colors[idx][1]})` };
};

const refreshRecommend = () => {
  shuffleKey.value++;
};

onMounted(() => {
  if (songsStore.songs.length === 0) {
    songsStore.fetchSongs();
  }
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
</style>
