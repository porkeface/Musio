<template>
  <section class="carousel-section">
    <div class="section-header">
      <h2 class="section-title">
        <i class="fa-solid fa-fire-flame-curved"></i>
        精选发现
      </h2>
      <div class="nav-controls" v-if="songs.length > visibleCount">
        <button
          class="nav-circle-btn"
          aria-label="上一页"
          :class="{ disabled: currentIndex <= 0 }"
          @click="prev"
        >
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button
          class="nav-circle-btn"
          aria-label="下一页"
          :class="{ disabled: currentIndex >= maxIndex }"
          @click="next"
        >
          <i class="fa-solid fa-chevron-right"></i>
        </button>
      </div>
    </div>

    <div v-if="songs.length === 0" class="carousel-placeholder">
      <i class="fa-solid fa-compact-disc fa-spin"></i>
      <span>寻找动听旋律...</span>
    </div>
    
    <div v-else class="carousel-viewport">
      <div class="carousel-track" :style="{ transform: `translateX(-${offset}px)` }">
        <div 
          v-for="song in songs" 
          :key="song.fingerprint"
          class="song-card" 
          @click="playSong(song)"
        >
          <div class="cover-wrapper" :style="getCoverStyle(song)">
            <div class="glass-shine"></div>
            <i v-if="!coverMap[song.fingerprint]" class="fa-solid fa-music"></i>
            <div class="play-overlay">
              <div class="play-button-inner">
                <i class="fa-solid fa-play"></i>
              </div>
            </div>
          </div>
          <div class="info-wrapper">
            <span class="song-name">{{ song.title }}</span>
            <span class="song-singer">{{ song.artist }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import { hashString } from '@/utils/hashString';
import { useCoverMap } from '@/composables/useCoverMap';

const songsStore = useSongsStore();
const currentIndex = ref(0);

// 配置项
const cardWidth = 180;
const cardGap = 20;
const visibleCount = 4; // 一次展示4首

// 获取歌曲列表
const songs = computed(() => songsStore.songs);
const { coverMap } = useCoverMap(songs);

// 最大索引限制（确保右侧不留白）
const maxIndex = computed(() => {
  return Math.max(0, songs.value.length - visibleCount);
});

// 计算偏移量
const offset = computed(() => {
  return currentIndex.value * (cardWidth + cardGap);
});

const getCoverStyle = (song: Song) => {
  const url = coverMap.value[song.fingerprint];
  if (url) {
    return { backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const colors = [
    ['#ff9a9e', '#fecfef'],
    ['#a1c4fd', '#c2e9fb'],
    ['#84fab0', '#8fd3f4'],
    ['#fccb90', '#d57eeb'],
    ['#e0c3fc', '#8ec5fc']
  ];
  const colorIdx = hashString(song.fingerprint) % colors.length;
  return {
    background: `linear-gradient(135deg, ${colors[colorIdx][0]}, ${colors[colorIdx][1]})`
  };
};

const next = () => {
  if (currentIndex.value < maxIndex.value) {
    // 每次点击跳转一个展示页的距离，但不超过最大索引
    currentIndex.value = Math.min(maxIndex.value, currentIndex.value + visibleCount);
  }
};

const prev = () => {
  if (currentIndex.value > 0) {
    // 每次点击回退一个展示页的距离
    currentIndex.value = Math.max(0, currentIndex.value - visibleCount);
  }
};

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

onMounted(async () => {
  if (songsStore.songs.length === 0) {
    await songsStore.fetchSongs();
  }
});
</script>

<style scoped>
.carousel-section {
  width: 100%;
  margin-bottom: 40px;
  position: relative;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 0 5px;
}

.section-title {
  font-size: 20px;
  color: white;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 12px;
}

.section-title i {
  color: #ff9b9b;
  font-size: 22px;
}

.nav-controls {
  display: flex;
  gap: 10px;
}

.nav-circle-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.nav-circle-btn:not(.disabled):hover {
  background: rgba(255, 255, 255, 0.2);
  transform: scale(1.1);
}

.nav-circle-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.carousel-viewport {
  width: 100%;
  overflow: hidden;
  padding: 10px 5px 20px 5px;
}

.carousel-track {
  display: flex;
  gap: 20px; /* 即 cardGap */
  transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1);
}

.song-card {
  flex: 0 0 180px; /* 即 cardWidth */
  max-width: 180px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.song-card:hover {
  transform: translateY(-8px);
}

.cover-wrapper {
  width: 180px;
  height: 180px;
  flex-shrink: 0;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.cover-wrapper i.fa-music {
  font-size: 50px;
  color: rgba(255, 255, 255, 0.7);
}

.play-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.3s ease;
  backdrop-filter: blur(2px);
}

.play-button-inner {
  width: 50px;
  height: 50px;
  background: #ff9b9b;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 15px rgba(255, 155, 155, 0.4);
  transform: scale(0.8);
}

.play-button-inner i {
  color: white;
  font-size: 20px;
  margin-left: 3px;
}

.song-card:hover .play-overlay {
  opacity: 1;
}

.info-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 4px;
  min-width: 0;
  width: 100%;
  overflow: hidden;
}

.song-name {
  display: block;
  font-size: 15px;
  font-weight: 600;
  color: white;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-singer {
  display: block;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.carousel-placeholder {
  height: 240px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.3);
}

@media (max-width: 1000px) {
  .song-card { flex: 0 0 150px; }
  .cover-wrapper { width: 150px; height: 150px; }
}
</style>
