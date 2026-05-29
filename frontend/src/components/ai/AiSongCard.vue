<template>
  <div
    class="song-card"
    :class="{ 'is-playing': isCurrentlyPlaying }"
    :style="{ animationDelay: `${index * 60}ms` }"
    @click="handlePlay"
  >
    <!-- 封面 -->
    <div class="song-cover" :style="coverStyle">
      <img
        v-if="coverUrl"
        :src="coverUrl"
        :alt="song.title"
        class="cover-img"
        loading="lazy"
        @error="onCoverError"
      />
      <div v-else class="cover-fallback">
        <i class="fas fa-music"></i>
      </div>
      <!-- 播放覆盖层 -->
      <div class="cover-play-overlay">
        <i class="fas fa-play"></i>
      </div>
      <!-- 正在播放指示器 -->
      <div v-if="isCurrentlyPlaying" class="playing-indicator">
        <span></span><span></span><span></span>
      </div>
    </div>

    <!-- 歌曲信息 -->
    <div class="song-info">
      <div class="song-title">{{ song.title }}</div>
      <div class="song-meta">
        <span class="song-artist">{{ song.artist }}</span>
        <span v-if="song.album" class="song-album"> · {{ song.album }}</span>
      </div>
      <div v-if="song.reason" class="song-reason">{{ song.reason }}</div>
    </div>

    <!-- 操作按钮 -->
    <div class="song-actions" @click.stop>
      <button
        class="action-btn play-btn"
        @click.stop="handlePlay"
        :title="isCurrentlyPlaying ? '正在播放' : '播放'"
      >
        <i :class="isCurrentlyPlaying ? 'fas fa-volume-up' : 'fas fa-play'"></i>
      </button>
      <button
        class="action-btn queue-btn"
        @click.stop="handleAddToQueue"
        title="加入队列"
      >
        <i class="fas fa-plus"></i>
      </button>
      <button
        class="action-btn like-btn"
        :class="{ liked: isLiked }"
        @click.stop="handleToggleLike"
        :title="isLiked ? '取消收藏' : '收藏'"
      >
        <i :class="isLiked ? 'fas fa-heart' : 'far fa-heart'"></i>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSongsStore } from '@/store/songs'
import type { SongReference } from '@/composables/useAiChat'

const props = defineProps<{
  song: SongReference
  index: number
}>()

const songsStore = useSongsStore()
const coverLoadError = ref(false)

const isCurrentlyPlaying = computed(() => {
  return songsStore.currentSong?.fingerprint === props.song.fingerprint
})

const isLiked = computed(() => {
  return songsStore.likedSet[props.song.fingerprint] ?? false
})

/** 从 store 中查找完整 Song 对象，如果找不到则构建一个最小对象 */
const playableSong = computed(() => {
  const found = songsStore.songs.find(s => s.fingerprint === props.song.fingerprint)
  if (found) return found
  // 构建最小 Song 对象用于播放
  return {
    fingerprint: props.song.fingerprint,
    title: props.song.title,
    artist: props.song.artist,
    album: props.song.album || null,
    url: `/api/music/stream/${props.song.fingerprint}`,
    filename: '',
    size: 0,
    format: 'mp3',
    created_at: new Date().toISOString(),
  } as any
})

/** 封面样式 */
const coverStyle = computed(() => {
  const hash = hashString(props.song.fingerprint)
  const hue = hash % 360
  return {
    background: coverLoadError.value
      ? `linear-gradient(135deg, hsl(${hue}, 60%, 35%), hsl(${(hue + 60) % 360}, 50%, 25%))`
      : undefined,
  }
})

const coverUrl = computed(() => {
  if (coverLoadError.value) return null
  return `/api/cover/${props.song.fingerprint}`
})

function onCoverError() {
  coverLoadError.value = true
}

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function handlePlay() {
  songsStore.setCurrentSong(playableSong.value)
}

function handleAddToQueue() {
  songsStore.addToQueue(playableSong.value)
}

function handleToggleLike() {
  songsStore.toggleLike(props.song.fingerprint)
}
</script>

<style scoped>
.song-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.23, 1, 0.32, 1);
  animation: cardSlideIn 0.35s cubic-bezier(0.23, 1, 0.32, 1) both;
}

.song-card:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(165, 216, 255, 0.2);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  transform: translateY(-1px);
}

.song-card.is-playing {
  border-left: 2px solid rgba(165, 216, 255, 0.5);
  background: rgba(165, 216, 255, 0.06);
}

/* 封面 */
.song-cover {
  width: 52px;
  height: 52px;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  position: relative;
}

.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.3);
  font-size: 18px;
}

.cover-play-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 0.2s;
  color: white;
  font-size: 16px;
}

.song-card:hover .cover-play-overlay {
  opacity: 1;
}

.playing-indicator {
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 12px;
}

.playing-indicator span {
  display: block;
  width: 3px;
  background: rgba(165, 216, 255, 0.9);
  border-radius: 1px;
  animation: equalizerBounce 0.6s ease-in-out infinite alternate;
}

.playing-indicator span:nth-child(1) { height: 4px; animation-delay: 0s; }
.playing-indicator span:nth-child(2) { height: 8px; animation-delay: 0.15s; }
.playing-indicator span:nth-child(3) { height: 6px; animation-delay: 0.3s; }

/* 歌曲信息 */
.song-info {
  flex: 1;
  min-width: 0;
}

.song-title {
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.95);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.song-meta {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
  margin-top: 2px;
}

.song-reason {
  font-size: 11px;
  color: rgba(165, 216, 255, 0.7);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
  margin-top: 2px;
}

/* 操作按钮 */
.song-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.action-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  transition: all 0.2s;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.9);
}

.action-btn.play-btn {
  background: linear-gradient(135deg, #ff6b6b, #e85d5d);
  color: white;
}

.action-btn.play-btn:hover {
  background: linear-gradient(135deg, #ff8b8b, #f06b6b);
  transform: scale(1.05);
}

.action-btn.like-btn.liked {
  color: #ff6b6b;
}

/* 入场动画 */
@keyframes cardSlideIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes equalizerBounce {
  0% { transform: scaleY(0.3); }
  100% { transform: scaleY(1); }
}

/* 移动端适配 */
@media (max-width: 400px) {
  .song-cover {
    width: 44px;
    height: 44px;
    border-radius: 8px;
  }

  .song-reason {
    display: none;
  }

  .action-btn {
    width: 36px;
    height: 36px;
  }
}
</style>
