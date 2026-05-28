<template>
  <div class="base-song-list-wrapper">
    <!-- 骨架屏加载状态 -->
    <div v-if="isLoading && songs.length === 0" class="skeleton-list">
      <div v-for="n in 6" :key="n" class="skeleton-row">
        <div class="skeleton-idx"></div>
        <div class="skeleton-info">
          <div class="skeleton-title"></div>
          <div class="skeleton-artist"></div>
        </div>
        <div class="skeleton-controls">
          <div class="skeleton-btn"></div>
          <div class="skeleton-btn"></div>
        </div>
      </div>
    </div>

    <div v-else-if="showPlaceholder && songs.length === 0" class="empty-list">
      <i class="fa-solid fa-compact-disc"></i>
      <span>暂无曲目</span>
    </div>

    <div class="song-list">
      <div 
        v-for="(song, index) in songs" 
        :key="song.fingerprint"
        class="song-row"
        :class="{ 'is-playing': songsStore.currentSong?.fingerprint === song.fingerprint }"
        @click="handleItemClick($event, song)"
      >
        <!-- 序号 / 播放动画 -->
        <div class="song-idx">
          <span v-if="songsStore.currentSong?.fingerprint !== song.fingerprint">{{ (index + 1).toString().padStart(2, '0') }}</span>
          <div v-else class="playing-bars">
            <i></i><i></i><i></i>
          </div>
        </div>

        <!-- 歌曲详情 (双行展示) -->
        <div class="song-info">
          <div class="song-title">{{ song.title }}</div>
          <div class="song-artist">{{ song.artist }}</div>
        </div>

        <!-- 控制按钮 -->
        <div class="controls">
          <slot name="controls" :song="song">
            <button
              class="icon-btn favorite-btn"
              :class="{ 'active': songsStore.likedSet[song.fingerprint] }"
              @click.stop="handleToggleLike(song)"
            >
              <i :class="songsStore.likedSet[song.fingerprint] ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
            </button>
            <button class="icon-btn" @click.stop="showPlaylistPicker(song)">
              <i class="fa-regular fa-plus"></i>
            </button>
            <button
              class="icon-btn ai-analyze-btn"
              :class="{ 'analyzing': analyzingFingerprints.has(song.fingerprint) }"
              :disabled="analyzingFingerprints.has(song.fingerprint)"
              @click.stop="handleAiAnalyze(song)"
              title="AI 分析"
            >
              <i v-if="analyzingFingerprints.has(song.fingerprint)" class="fa-solid fa-spinner fa-spin"></i>
              <i v-else class="fa-solid fa-brain"></i>
            </button>
          </slot>
        </div>
      </div>
    </div>

    <!-- 使用 Teleport 挂载到 body -->
    <Teleport to="body">
      <div v-if="showPlaylistModal" class="modal-overlay" @click="showPlaylistModal = false">
        <div class="modal-content" @click.stop>
          <div class="modal-header">
            <h3>添加到歌单</h3>
            <button class="close-icon" @click="showPlaylistModal = false">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div v-if="songlists.length === 0" class="empty-tip">暂无歌单，请先创建</div>
            <div v-else class="playlist-scroller">
              <div 
                v-for="list in songlists" 
                :key="list.id" 
                class="playlist-option" 
                @click="addToPlaylist(list.id)"
              >
                <div class="playlist-icon"><i class="fa-solid fa-music"></i></div>
                <span>{{ list.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import { useSonglistsStore } from '@/store/songlists';
import { useAiRecommend } from '@/composables/useAiRecommend';
import { useToast } from '@/composables/useToast';
import type { Song } from '@/types/song';

interface Props {
  showPlaceholder?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  showPlaceholder: true
});

const songsStore = useSongsStore();
const songlistsStore = useSonglistsStore();
const { analyzeSong } = useAiRecommend();
const { success, error: showError } = useToast();

const songs = computed(() => songsStore.songs);
const isLoading = computed(() => songsStore.loading);
const songlists = computed(() => {
  const groups = songlistsStore.songlistGroups;
  return Array.isArray(groups[0]) ? groups.flat() : groups;
});

const showPlaylistModal = ref(false);
const selectedSong = ref<Song | null>(null);
const analyzingFingerprints = ref<Set<string>>(new Set());

const handleAiAnalyze = async (song: Song) => {
  if (analyzingFingerprints.value.has(song.fingerprint)) return;
  analyzingFingerprints.value = new Set([...analyzingFingerprints.value, song.fingerprint]);
  try {
    const result = await analyzeSong(song.fingerprint);
    success(`AI 分析完成：${result.genre} / ${result.mood} / ${result.bpm} BPM`);
  } catch {
    showError('AI 分析失败，请稍后重试');
  } finally {
    const next = new Set(analyzingFingerprints.value);
    next.delete(song.fingerprint);
    analyzingFingerprints.value = next;
  }
};

onMounted(() => {
  if (songsStore.songs.length === 0) {
    songsStore.fetchSongs();
  }
  songlistsStore.fetchSonglists();
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const handleItemClick = (event: MouseEvent, song: Song) => {
  const songControls = (event.target as HTMLElement).closest('.controls');
  if (!songControls) playSong(song);
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.fingerprint);
};

const showPlaylistPicker = (song: Song) => {
  selectedSong.value = song;
  showPlaylistModal.value = true;
};

const addToPlaylist = async (playlistId: string) => {
  if (selectedSong.value) {
    const success = await songlistsStore.addSongToPlaylist(playlistId, selectedSong.value.fingerprint);
    if (success) showPlaylistModal.value = false;
  }
};

defineExpose({ songs, playSong, handleItemClick });
</script>

<style scoped>
.base-song-list-wrapper {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

.song-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-height: calc(100vh - 220px);
  overflow-y: auto;
  padding-right: 10px; /* 增加内边距为滚动条留位 */
  box-sizing: border-box; /* 关键：确保 padding 不会增加容器的总宽度 */
}


/* 极简滚动条 */
.song-list::-webkit-scrollbar {
  width: 4px;
}
.song-list::-webkit-scrollbar-track {
  background: transparent;
}
.song-list::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 10px;
}
.song-list::-webkit-scrollbar-thumb:hover {
  background: var(--border-strong);
}

.song-row {
  display: flex;
  align-items: center;
  padding: 10px 20px;
  background: var(--bg-surface);
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  border: 1px solid var(--border);
}

.song-row:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(8px);
}

.song-row.is-playing {
  background: rgba(255, 107, 107, 0.1);
  border-color: rgba(255, 107, 107, 0.2);
}

.song-idx {
  width: 40px;
  font-family: monospace;
  font-size: 14px;
  color: var(--text-muted);
  font-weight: bold;
}

.song-row.is-playing .song-idx {
  color: #ff6b6b;
}

.song-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.song-title {
  color: var(--text-primary);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-artist {
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-row.is-playing .song-title {
  color: #ff6b6b;
}

.controls {
  display: flex;
  gap: 12px;
  margin-left: 20px;
}

.icon-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 16px;
  cursor: pointer;
  transition: 0.3s;
  padding: 5px;
}

.icon-btn:hover {
  color: var(--text-primary);
  transform: scale(1.15);
}

.favorite-btn.active {
  color: #ff6b6b;
}

.ai-analyze-btn {
  color: var(--text-muted);
}

.ai-analyze-btn:hover:not(:disabled) {
  color: #a5d8ff;
}

.ai-analyze-btn.analyzing {
  color: #a5d8ff;
  pointer-events: none;
  opacity: 0.7;
}

/* 播放中动效 */
.playing-bars {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 14px;
}
.playing-bars i {
  width: 2.5px;
  background: #ff6b6b;
  animation: equalize 0.8s infinite;
}
.playing-bars i:nth-child(2) { animation-delay: 0.2s; }
.playing-bars i:nth-child(3) { animation-delay: 0.4s; }
@keyframes equalize {
  0% { height: 4px; } 50% { height: 14px; } 100% { height: 4px; }
}

.empty-list {
  padding: 60px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 15px;
  color: var(--text-muted);
}
.empty-list i { font-size: 40px; }

/* 骨架屏 */
.skeleton-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

.skeleton-row {
  display: flex;
  align-items: center;
  padding: 10px 20px;
  background: var(--bg-surface);
  border-radius: 14px;
  border: 1px solid var(--border);
  gap: 20px;
}

.skeleton-idx {
  width: 40px;
  height: 16px;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--border) 25%, rgba(255,255,255,0.08) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}

.skeleton-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skeleton-title {
  height: 16px;
  width: 60%;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--border) 25%, rgba(255,255,255,0.08) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  animation-delay: 0.1s;
}

.skeleton-artist {
  height: 12px;
  width: 40%;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--border) 25%, rgba(255,255,255,0.08) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  animation-delay: 0.2s;
}

.skeleton-controls {
  display: flex;
  gap: 12px;
}

.skeleton-btn {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(90deg, var(--border) 25%, rgba(255,255,255,0.08) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  animation-delay: 0.3s;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* 弹窗优化 */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(10px); display: flex; align-items: center;
  justify-content: center; z-index: 10000;
}

.modal-content {
  background: var(--bg-card);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border);
  padding: 30px; border-radius: 24px;
  width: 360px; color: var(--text-primary);
  box-shadow: var(--shadow-lg);
}

.playlist-scroller {
  max-height: 300px; overflow-y: auto;
  margin-top: 20px; display: flex; flex-direction: column; gap: 8px;
}

.playlist-option {
  display: flex; align-items: center; gap: 15px;
  padding: 12px 16px; border-radius: 12px;
  background: var(--bg-surface);
  cursor: pointer; transition: 0.3s;
}

.playlist-option:hover {
  background: rgba(255, 255, 255, 0.15);
  transform: scale(1.02);
}

.playlist-icon {
  width: 40px; height: 40px; border-radius: 8px;
  background: linear-gradient(135deg, #a1c4fd, #c2e9fb);
  display: flex; align-items: center; justify-content: center;
  color: #fff;
}
</style>