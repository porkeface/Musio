<template>
  <section class="dashboard-section">
    <div class="section-header">
      <h2 class="section-title">
        <i class="fa-solid fa-brain"></i>
        AI 为你推荐
      </h2>
      <button class="refresh-btn" aria-label="刷新推荐" @click="refresh" :disabled="loading">
        <i class="fa-solid fa-arrows-rotate" :class="{ 'fa-spin': loading }"></i>
      </button>
    </div>
    <div v-if="loading && recommendations.length === 0" class="ai-loading">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <span>AI 正在分析你的音乐品味...</span>
    </div>
    <div v-else-if="recommendations.length === 0" class="empty-hint">暂无推荐，多听几首歌吧</div>
    <div v-else class="ai-scroll-row">
      <div
        v-for="rec in recommendations"
        :key="rec.song.fingerprint"
        class="ai-card"
        @click="playSong(rec.song)"
      >
        <div class="ai-card-cover" :style="getCoverStyle(rec.song)">
          <i v-if="!coverMap[rec.song.fingerprint]" class="fa-solid fa-music"></i>
          <span class="ai-match-badge">{{ rec.score }}%</span>
        </div>
        <div class="ai-card-info">
          <span class="ai-card-title">{{ rec.song.title }}</span>
          <span class="ai-card-artist">{{ rec.song.artist }}</span>
          <span class="ai-card-reason">{{ rec.reason }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useSongsStore } from '@/store/songs'
import { useAiRecommend } from '@/composables/useAiRecommend'
import type { AiRecommendation } from '@/composables/useAiRecommend'
import { useCoverMap } from '@/composables/useCoverMap'
import { hashString } from '@/utils/hashString'
import type { Song } from '@/types/song'

const songsStore = useSongsStore()
const { recommendations, loading, fetchRecommendations } = useAiRecommend()
const { coverMap } = useCoverMap(computed(() => songsStore.songs))

const getCoverStyle = (song: Song) => {
  const url = coverMap.value[song.fingerprint]
  if (url) {
    return { backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  const colors = [['#ff9a9e', '#fecfef'], ['#a1c4fd', '#c2e9fb'], ['#84fab0', '#8fd3f4']]
  const idx = hashString(song.fingerprint) % colors.length
  return { background: `linear-gradient(135deg, ${colors[idx][0]}, ${colors[idx][1]})` }
}

const loadRecommendations = async () => {
  if (songsStore.songs.length === 0) return
  // 用第一首歌的 fingerprint 作为上下文（mock）
  const randomIdx = Math.floor(Math.random() * songsStore.songs.length)
  const contextSong = songsStore.songs[randomIdx]
  await fetchRecommendations(contextSong.fingerprint, songsStore.songs)
}

const refresh = async () => {
  await loadRecommendations()
}

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song)
}

onMounted(async () => {
  if (songsStore.songs.length === 0) {
    await songsStore.fetchSongs()
  }
  await loadRecommendations()
})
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
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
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

.refresh-btn:hover:not(:disabled) {
  color: white;
  background-color: rgba(255, 255, 255, 0.2);
  transform: rotate(180deg);
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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

.ai-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 0;
  color: var(--text-secondary);
  font-size: 14px;
  background: var(--bg-surface);
  border-radius: 12px;
  border: 1px solid var(--border);
}

.ai-loading i {
  font-size: 28px;
  color: #a5d8ff;
}

.ai-scroll-row {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  padding-bottom: 8px;
  scrollbar-width: none;
}

.ai-scroll-row::-webkit-scrollbar {
  display: none;
}

.ai-card {
  flex-shrink: 0;
  width: 180px;
  border-radius: 14px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
}

.ai-card:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(165, 216, 255, 0.3);
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2);
}

.ai-card-cover {
  width: 100%;
  height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.03));
}

.ai-card-cover i {
  font-size: 36px;
  color: rgba(255, 255, 255, 0.4);
}

.ai-match-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(165, 216, 255, 0.2);
  color: #a5d8ff;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 10px;
  backdrop-filter: blur(8px);
  border: 1px solid rgba(165, 216, 255, 0.2);
}

.ai-card-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px;
  overflow: hidden;
}

.ai-card-title {
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ai-card-artist {
  color: var(--text-secondary);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ai-card-reason {
  color: #a5d8ff;
  font-size: 10px;
  opacity: 0.7;
  margin-top: 2px;
}
</style>
