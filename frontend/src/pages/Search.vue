<template>
  <BaseLayout body-width="1000px" body-padding="20px">
    <!-- 搜索头部 -->
    <div class="search-hero">
      <div class="hero-main">
        <div class="search-icon-box">
          <i class="fa-solid fa-search"></i>
        </div>
        <div class="hero-text">
          <h1 class="main-title">搜索结果</h1>
          <div class="stats">
            <span class="query">"{{ searchQuery }}"</span>
            <span class="dot">·</span>
            <span class="count">{{ songs.length }} 首歌曲</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索结果列表 -->
    <div class="song-list-wrapper">
      <div v-if="loading" class="loading-state">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>正在搜索...</span>
      </div>

      <div v-else-if="error" class="error-state">
        <i class="fa-solid fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button @click="search">重试</button>
      </div>

      <template v-else>
        <div v-if="songs.length > 0" class="list-header">
          <span class="col-idx">#</span>
          <span class="col-title">标题</span>
          <span class="col-artist">歌手</span>
          <span class="col-action">操作</span>
        </div>

        <main class="song-list-container">
          <div v-if="songs.length === 0 && searchQuery" class="empty-tip">
            <i class="fa-solid fa-search"></i>
            <p>未找到相关歌曲</p>
            <p class="sub-tip">尝试其他关键词</p>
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
                <button
                  class="favorite-btn"
                  :class="{ 'active': song.is_liked }"
                  @click.stop="handleToggleLike(song)"
                >
                  <i :class="song.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
                </button>
              </div>
            </div>
          </div>
        </main>
      </template>
    </div>
  </BaseLayout>
</template>

<script setup lang="ts" name="SearchPage">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const route = useRoute();
const songsStore = useSongsStore();

const songs = ref<Song[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
let abortController: AbortController | null = null;

const searchQuery = computed(() => (route.query.q as string) || '');

const search = async () => {
  if (!searchQuery.value.trim()) {
    songs.value = [];
    return;
  }

  // 取消上一次请求
  if (abortController) abortController.abort();
  abortController = new AbortController();

  loading.value = true;
  error.value = null;

  try {
    const userId = songsStore.getCurrentUserId();
    const response = await fetch(
      `/api/music/search?q=${encodeURIComponent(searchQuery.value)}&user_id=${encodeURIComponent(userId)}`,
      { signal: abortController.signal }
    );

    if (!response.ok) throw new Error('搜索失败');

    const data = await response.json();
    songs.value = data;
  } catch (e: unknown) {
    if (e instanceof DOMException && e.name === 'AbortError') return;
    error.value = '搜索失败，请重试';
    songs.value = [];
  } finally {
    loading.value = false;
  }
};

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.fingerprint);
  const s = songs.value.find(s => s.fingerprint === song.fingerprint);
  if (s) s.is_liked = s.is_liked ? 0 : 1;
};

watch(searchQuery, () => {
  search();
});

onMounted(() => {
  search();
});
</script>

<style scoped>
.search-hero {
  padding: 20px 24px;
  background: linear-gradient(to bottom, rgba(160, 196, 255, 0.1) 0%, transparent 100%);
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

.search-icon-box {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #a0c4ff 0%, #6096ff 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(96, 150, 255, 0.2);
  flex-shrink: 0;
}

.search-icon-box i {
  font-size: 28px;
  color: white;
}

.hero-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.main-title {
  font-size: 22px;
  font-weight: 800;
  color: white;
  margin: 0;
}

.stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.query {
  color: #a0c4ff;
  font-weight: 500;
}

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
  max-height: calc(100vh - 280px);
  overflow-y: auto;
  padding-right: 4px;
}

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

.col-idx {
  width: 40px;
  font-family: monospace;
  font-size: 13px;
  opacity: 0.4;
}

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

.col-artist {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
}

.col-action {
  width: 60px;
  display: flex;
  justify-content: flex-end;
}

.playing-gif {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.playing-gif i {
  width: 2px;
  background: #ff6b6b;
  animation: equalize 0.8s infinite;
}

@keyframes equalize {
  0% { height: 3px; }
  50% { height: 12px; }
  100% { height: 3px; }
}

.favorite-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.3);
  font-size: 18px;
  cursor: pointer;
  transition: 0.3s;
}

.favorite-btn:hover {
  color: #ff6b6b;
}

.favorite-btn.active {
  color: #ff6b6b;
}

.empty-tip {
  padding: 100px 0;
  text-align: center;
  color: rgba(255, 255, 255, 0.2);
}

.empty-tip i {
  font-size: 48px;
  margin-bottom: 16px;
}

.sub-tip {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.15);
  margin-top: 8px;
}

.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 80px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.loading-state i,
.error-state i {
  font-size: 32px;
  color: rgba(255, 255, 255, 0.3);
}

.error-state button {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  padding: 10px 24px;
  border-radius: 12px;
  cursor: pointer;
  transition: 0.3s;
}

.error-state button:hover {
  background: rgba(255, 255, 255, 0.2);
}

@media (max-width: 768px) {
  .col-artist {
    display: none;
  }
}
</style>
