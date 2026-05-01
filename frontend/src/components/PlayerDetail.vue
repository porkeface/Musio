<template>
  <Transition name="slide-up">
    <div v-if="show" class="player-detail-card" :style="dynamicBg">
      <!-- 模糊背景层 -->
      <div class="blur-bg"></div>
      
      <!-- 顶部操作栏 -->
      <header class="detail-header">
        <button class="close-btn" @click="$emit('close')">
          <i class="fa-solid fa-chevron-down"></i>
        </button>
        <div class="header-info">
          <span class="playing-from">正在播放</span>
          <span class="playlist-name">{{ song?.album || '未知专辑' }}</span>
        </div>
        <button class="share-btn"><i class="fa-solid fa-share-nodes"></i></button>
      </header>

      <main class="detail-body">
        <!-- 左侧：唱片封面区 -->
        <div class="cover-section">
          <div class="vinyl-record" :class="{ 'is-playing': isPlaying }">
            <div class="vinyl-cover" :style="coverStyle">
              <i v-if="!hasRealCover" class="fa-solid fa-music"></i>
            </div>
          </div>
          <div class="song-meta">
            <h1 class="song-title">{{ song?.title }}</h1>
            <p class="song-artist">{{ song?.artist }}</p>
          </div>
        </div>

        <!-- 右侧：歌词滚动区 -->
        <div class="lyrics-section" ref="lyricContainer">
          <!-- 加载状态 -->
          <div v-if="loadingLyrics" class="lyrics-loading">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>正在搜索歌词...</span>
          </div>

          <!-- 歌词内容 -->
          <div v-else class="lyrics-scroll-wrapper" :style="lyricScrollStyle">
            <div
              v-for="(line, index) in lyrics"
              :key="index"
              class="lyric-line"
              :class="{ 'active': currentLineIndex === index }"
              @click="seekToLyric(line.time)"
            >
              {{ line.text }}
            </div>
            <div v-if="lyrics.length === 0" class="no-lyrics">
              暂无歌词，请享受这段旋律
            </div>
          </div>
        </div>
      </main>

      <!-- 底部动作条 -->
      <footer class="detail-footer">
        <div class="action-row">
          <button class="action-btn"><i class="fa-regular fa-heart"></i></button>
          <button class="action-btn"><i class="fa-solid fa-download"></i></button>
          <button class="action-btn"><i class="fa-solid fa-list-ul"></i></button>
          <button class="action-btn"><i class="fa-regular fa-comment-dots"></i></button>
        </div>
      </footer>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { searchLyrics, parseLRC, getCurrentLyricIndex } from '@/utils/lyrics';
import type { LyricLine } from '@/utils/lyrics';
import type { Song } from '@/types/song';

const props = defineProps<{
  show: boolean;
  song: Song | null;
  isPlaying: boolean;
  currentTime: number;
}>();

const emit = defineEmits(['close', 'seek']);

const lyricContainer = ref<HTMLElement | null>(null);
const currentLineIndex = ref(-1);
const lyrics = ref<LyricLine[]>([]);
const loadingLyrics = ref(false);

// 歌曲变化时加载歌词
watch(() => props.song, async (newSong) => {
  if (!newSong) {
    lyrics.value = [];
    return;
  }

  loadingLyrics.value = true;
  lyrics.value = [];
  currentLineIndex.value = -1;

  try {
    const data = await searchLyrics(
      newSong.title,
      newSong.artist,
      newSong.album
    );

    if (data?.syncedLyrics) {
      lyrics.value = parseLRC(data.syncedLyrics);
    } else if (data?.plainLyrics) {
      // 降级为纯文本歌词（无时间戳）
      lyrics.value = data.plainLyrics.split('\n').map((text, i) => ({
        time: i * 3,
        text
      }));
    }
  } catch (error) {
    console.error('歌词加载失败:', error);
  } finally {
    loadingLyrics.value = false;
  }
}, { immediate: true });

// 当前时间变化时更新高亮行
watch(() => props.currentTime, (time) => {
  if (!lyrics.value.length) return;

  const newIndex = getCurrentLyricIndex(lyrics.value, time);
  if (newIndex !== currentLineIndex.value) {
    currentLineIndex.value = newIndex;
  }
});

const lyricScrollStyle = computed(() => {
  if (currentLineIndex.value === -1) return {};
  const offset = currentLineIndex.value * 50 - 120;
  return { transform: `translateY(-${offset}px)` };
});

const seekToLyric = (time: number) => emit('seek', time);

const dynamicBg = computed(() => {
  const colors = [['#4a148c', '#1a237e'], ['#004d40', '#006064'], ['#1a1a1a', '#333333']];
  const idx = (props.song?.id || 0) % colors.length;
  return { background: `linear-gradient(135deg, ${colors[idx][0]}ee 0%, ${colors[idx][1]}ee 100%)` };
});

const coverStyle = computed(() => {
  const colors = [['#ff9a9e', '#fecfef'], ['#a1c4fd', '#c2e9fb'], ['#84fab0', '#8fd3f4']];
  const idx = (props.song?.id || 0) % colors.length;
  return { background: `linear-gradient(135deg, ${colors[idx][0]}, ${colors[idx][1]})` };
});

const hasRealCover = ref(false);
</script>

<style scoped>
.player-detail-card {
  position: fixed;
  bottom: 125px; /* 在播放条上方 */
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 1100px;
  height: calc(100vh - 160px);
  z-index: 3000;
  overflow: hidden;
  color: white;
  display: flex;
  flex-direction: column;
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
}

.blur-bg {
  position: absolute;
  inset: 0;
  backdrop-filter: blur(60px) saturate(160%);
  z-index: -1;
}

.detail-header {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 30px;
}

.close-btn, .share-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 22px;
  cursor: pointer;
  transition: 0.3s;
}

.close-btn:hover { transform: translateY(3px); color: white; }

.header-info { text-align: center; }
.playing-from { font-size: 10px; text-transform: uppercase; letter-spacing: 2px; color: rgba(255, 255, 255, 0.4); }
.playlist-name { font-size: 13px; font-weight: 600; display: block; }

.detail-body {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  padding: 0 60px;
  gap: 40px;
  min-height: 0;
}

/* 左侧：封面 */
.cover-section {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.vinyl-record {
  width: 320px;
  height: 320px;
  background: #111;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.4);
  border: 8px solid rgba(255, 255, 255, 0.05);
}

.vinyl-cover {
  width: 200px;
  height: 200px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.vinyl-cover i { font-size: 60px; color: white; }
.is-playing { animation: rotate 20s linear infinite; }
@keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.song-meta { margin-top: 30px; text-align: center; }
.song-title { font-size: 26px; margin-bottom: 6px; }
.song-artist { font-size: 16px; color: rgba(255, 255, 255, 0.5); }

/* 右侧：歌词 */
.lyrics-section {
  height: 350px;
  overflow: hidden;
  mask-image: linear-gradient(to bottom, transparent 0%, black 15%, black 85%, transparent 100%);
}

.lyrics-scroll-wrapper { transition: transform 0.6s cubic-bezier(0.23, 1, 0.32, 1); }
.lyric-line {
  height: 50px; line-height: 50px; font-size: 18px;
  color: rgba(255, 255, 255, 0.3); cursor: pointer; transition: 0.4s;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.lyric-line.active { color: white; font-size: 22px; font-weight: 700; }

.lyrics-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.lyrics-loading i {
  font-size: 24px;
}

.detail-footer {
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 30px;
}

.action-row { display: flex; gap: 40px; }
.action-btn {
  background: none; border: none; color: rgba(255, 255, 255, 0.5);
  font-size: 20px; cursor: pointer; transition: 0.3s;
}
.action-btn:hover { color: white; transform: scale(1.1); }

/* 动画适配中心定位 */
.slide-up-enter-active, .slide-up-leave-active {
  transition: all 0.6s cubic-bezier(0.32, 0.72, 0, 1);
}

.slide-up-enter-from, .slide-up-leave-to {
  transform: translateX(-50%) translateY(110%);
  opacity: 0;
}

.slide-up-enter-to, .slide-up-leave-from {
  transform: translateX(-50%) translateY(0);
  opacity: 1;
}

@media (max-width: 900px) {
  .detail-body { grid-template-columns: 1fr; gap: 20px; }
  .vinyl-record { width: 200px; height: 200px; }
  .vinyl-cover { width: 130px; height: 130px; }
  .lyrics-section { height: 200px; }
  .player-detail-card { height: 80vh; bottom: 100px; }
}
</style>
