<template>
  <div v-if="show" class="player-detail-wrapper">
    <!-- 全屏背景模糊遮罩 -->
    <Transition name="fade">
      <div v-if="show" class="page-backdrop" @click="$emit('close')"></div>
    </Transition>

    <!-- 详情大卡片 -->
    <Transition name="slide-up">
      <div v-if="show" class="player-detail-card" :style="dynamicBg">
        <div class="blur-bg"></div>
        
        <header class="detail-header">
          <button class="close-btn" aria-label="关闭" @click="$emit('close')">
            <i class="fa-solid fa-chevron-down"></i>
          </button>
          <div class="header-info">
            <span class="playing-from">正在播放</span>
            <span class="playlist-name">{{ song?.album || '未知专辑' }}</span>
          </div>
          <div class="header-actions">
            <button class="visualizer-btn" :class="{ active: isVisualizing }" @click="toggleVisualizer" title="音频可视化">
              <i class="fa-solid fa-chart-line"></i>
            </button>
            <button v-if="isVisualizing" class="visualizer-mode-btn" @click="cycleVisualizerMode" title="切换可视化模式">
              <i class="fa-solid fa-shuffle"></i>
            </button>
            <button class="karaoke-btn" aria-label="卡拉OK模式" :class="{ active: karaokeMode }" @click="karaokeMode = !karaokeMode" title="卡拉OK模式">
              <i class="fa-solid fa-microphone"></i>
            </button>
            <button class="share-btn" aria-label="分享" @click="shareSong"><i class="fa-solid fa-share-nodes"></i></button>
          </div>
        </header>

        <main class="detail-body">
          <div class="cover-section">
            <div class="vinyl-record" :class="{ 'is-playing': isPlaying }">
              <div class="vinyl-cover" :style="coverStyle">
                <i v-if="!hasRealCover" class="fa-solid fa-music"></i>
              </div>
            </div>
            <div class="visualizer-wrapper" v-show="isVisualizing">
              <canvas ref="visualizerCanvas" class="visualizer-canvas" width="400" height="120"></canvas>
            </div>
            <div class="song-meta">
              <h1 class="song-title">{{ song?.title }}</h1>
              <p class="song-artist">{{ song?.artist }}</p>
              <div v-if="aiTags" class="ai-tags">
                <span class="ai-tag genre-tag">{{ aiTags.genre }}</span>
                <span class="ai-tag mood-tag" :class="'mood-' + aiTags.mood">{{ aiTags.mood }}</span>
              </div>
            </div>
          </div>

          <div class="lyrics-section" ref="lyricContainer" @scroll="handleUserScroll">
            <div v-if="lyrics.length > 0" class="lyrics-toolbar">
              <button
                class="translate-btn"
                :class="{ active: showTranslation, loading: isTranslating }"
                :disabled="isTranslating"
                @click="toggleTranslation"
              >
                <i v-if="isTranslating" class="fa-solid fa-spinner fa-spin"></i>
                <i v-else class="fa-solid fa-language"></i>
                <span>{{ isTranslating ? '翻译中...' : (showTranslation ? '隐藏翻译' : '翻译') }}</span>
              </button>
            </div>

            <div v-if="loadingLyrics" class="lyrics-status">
              <i class="fa-solid fa-spinner fa-spin"></i>
              <span>正在搜索歌词...</span>
            </div>

            <div v-else-if="lyrics.length === 0" class="lyrics-status no-lyrics">
              <i class="fa-solid fa-comment-slash"></i>
              <span>暂未找到歌词</span>
              <p class="sub-hint">享受这一刻的旋律吧</p>
            </div>

            <div v-else class="lyrics-list">
              <div class="lyric-spacer"></div>
              <div
                v-for="(line, index) in lyrics"
                :key="index"
                class="lyric-line-wrapper"
                :class="{ 'active': currentLineIndex === index, 'click-flash': clickedLineIndex === index }"
                @click="handleLyricClick(line.time, index)"
              >
                <div
                  class="lyric-line"
                  :class="{ 'active': currentLineIndex === index, 'karaoke': karaokeMode && currentLineIndex === index }"
                  :style="currentLineIndex === index ? { '--progress': karaokeProgress } : {}"
                >
                  {{ line.text }}
                </div>
                <div
                  v-if="showTranslation && translatedTexts[index]"
                  class="lyric-translation"
                  :class="{ 'active': currentLineIndex === index }"
                >
                  {{ translatedTexts[index] }}
                </div>
              </div>
              <div class="lyric-spacer"></div>
            </div>
          </div>
        </main>

        <footer class="detail-footer">
          <div class="action-row">
            <button class="action-btn" aria-label="喜欢" :class="{ 'active': songsStore.likedSet[songsStore.currentSong?.fingerprint ?? ''] }" @click="songsStore.toggleLike(songsStore.currentSong?.fingerprint ?? '')">
              <i :class="songsStore.likedSet[songsStore.currentSong?.fingerprint ?? ''] ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
            </button>
            <button class="action-btn" aria-label="下载" @click="downloadSong"><i class="fa-solid fa-download"></i></button>
            <button class="action-btn" aria-label="播放队列" @click="openQueue"><i class="fa-solid fa-list-ul"></i></button>
            <button class="action-btn" aria-label="添加到歌单" @click="showPicker = true"><i class="fa-regular fa-plus"></i></button>
            <button class="action-btn" :class="{ active: showNfcPanel }" aria-label="碰一碰分享" @click="showNfcPanel = !showNfcPanel"><i class="fa-solid fa-bolt"></i></button>
            <button class="action-btn ai-recommend-btn" :class="{ active: showAiRecommendPanel }" aria-label="AI 推荐" @click="openAiRecommend"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          </div>
        </footer>

        <PlaylistPicker :show="showPicker" :song="song" @close="showPicker = false" />

        <!-- NFC 碰一碰分享面板 -->
        <Transition name="nfc-slide-up">
          <div v-if="showNfcPanel" class="nfc-panel-wrapper">
            <div class="nfc-panel-header">
              <span>碰一碰分享</span>
              <button class="close-nfc-btn" @click="showNfcPanel = false">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
            <NFCWriter v-if="song" :song="song" />
          </div>
        </Transition>

        <!-- AI 推荐面板 -->
        <Transition name="nfc-slide-up">
          <div v-if="showAiRecommendPanel" class="ai-recommend-panel">
            <div class="nfc-panel-header">
              <span><i class="fa-solid fa-wand-magic-sparkles"></i> AI 推荐</span>
              <button class="close-nfc-btn" @click="showAiRecommendPanel = false">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div v-if="aiRecommendLoading" class="ai-recommend-loading">
              <i class="fa-solid fa-spinner fa-spin"></i>
              <span>正在分析音乐偏好...</span>
            </div>
            <div v-else-if="aiRecommendations.length === 0" class="ai-recommend-empty">
              暂无推荐
            </div>
            <div v-else class="ai-recommend-list">
              <div
                v-for="rec in aiRecommendations"
                :key="rec.song.fingerprint"
                class="ai-recommend-item"
                @click="playAiRecommendSong(rec.song)"
              >
                <div class="ai-rec-info">
                  <span class="ai-rec-title">{{ rec.song.title }}</span>
                  <span class="ai-rec-artist">{{ rec.song.artist }}</span>
                </div>
                <div class="ai-rec-meta">
                  <span class="ai-rec-score">{{ rec.score }}%</span>
                  <span class="ai-rec-reason">{{ rec.reason }}</span>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue';
import { searchLyrics, parseLRC, getCurrentLyricIndex } from '@/utils/lyrics';
import type { LyricLine } from '@/utils/lyrics';
import type { Song } from '@/types/song';
import { hashString } from '@/utils/hashString';
import { useCover } from '@/composables/useCover';
import { useSongsStore } from '@/store/songs';
import { useToast } from '@/composables/useToast';
import { useAudioVisualizer } from '@/composables/useAudioVisualizer';
import { useAiLyrics } from '@/composables/useAiLyrics';
import { useAiRecommend } from '@/composables/useAiRecommend';
import NFCWriter from './NFCWriter.vue';
import PlaylistPicker from './PlaylistPicker.vue';

const songsStore = useSongsStore();
const { success } = useToast();
const { translateLyrics, isTranslating } = useAiLyrics();
const { recommendations: aiRecommendations, loading: aiRecommendLoading, fetchRecommendations } = useAiRecommend();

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
const isUserScrolling = ref(false);
const karaokeMode = ref(true);
const showNfcPanel = ref(false);
const showPicker = ref(false);
const clickedLineIndex = ref(-1);
let clickFlashTimer: ReturnType<typeof setTimeout> | null = null;
let scrollTimer: ReturnType<typeof setTimeout> | null = null;
let lyricsAbort: AbortController | null = null;

// 歌词翻译状态
const showTranslation = ref(false);
const translatedTexts = ref<string[]>([]);

// AI 推荐面板
const showAiRecommendPanel = ref(false);

// AI 标签
const aiTags = ref<{ genre: string; mood: string } | null>(null);

// 音频可视化
const { isVisualizing, connect, startVisualization, stopVisualization } = useAudioVisualizer();
const visualizerMode = ref<'bars' | 'wave' | 'circle'>('bars');
const visualizerCanvas = ref<HTMLCanvasElement | null>(null);

const toggleVisualizer = () => {
  if (isVisualizing.value) {
    stopVisualization()
  } else {
    const audioEl = document.getElementById('audio-player') as HTMLAudioElement
    if (audioEl && visualizerCanvas.value) {
      connect(audioEl)
      startVisualization(visualizerCanvas.value, visualizerMode.value)
    }
  }
}

const cycleVisualizerMode = () => {
  const modes: ('bars' | 'wave' | 'circle')[] = ['bars', 'wave', 'circle']
  const idx = modes.indexOf(visualizerMode.value)
  visualizerMode.value = modes[(idx + 1) % modes.length]
  if (isVisualizing.value) {
    stopVisualization()
    const audioEl = document.getElementById('audio-player') as HTMLAudioElement
    if (audioEl && visualizerCanvas.value) {
      startVisualization(visualizerCanvas.value, visualizerMode.value)
    }
  }
}

// 卡拉OK进度：当前行的填充百分比
const karaokeProgress = computed(() => {
  if (!karaokeMode.value || !lyrics.value.length || currentLineIndex.value < 0) return 0;
  const current = lyrics.value[currentLineIndex.value];
  const next = lyrics.value[currentLineIndex.value + 1];
  if (!current) return 0;
  if (!next) return 1;
  const progress = (props.currentTime - current.time) / (next.time - current.time);
  return Math.max(0, Math.min(1, progress));
});

const shareSong = () => {
  const song = songsStore.currentSong;
  if (!song) return;
  const text = `${song.title} - ${song.artist}`;
  navigator.clipboard.writeText(text).then(() => {
    success('已复制歌曲信息到剪贴板');
  });
};

const openQueue = () => {
  songsStore.queuePanelVisible = true;
};

const downloadSong = () => {
  const song = songsStore.currentSong;
  if (!song?.url) return;
  const a = document.createElement('a');
  a.href = song.url;
  a.download = `${song.title} - ${song.artist}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

watch(() => props.song, async (newSong) => {
  // 切歌时停止可视化
  stopVisualization();
  if (lyricsAbort) { lyricsAbort.abort(); lyricsAbort = null; }
  // 切歌时重置翻译状态
  showTranslation.value = false;
  translatedTexts.value = [];
  if (!newSong) { lyrics.value = []; return; }
  loadingLyrics.value = true;
  lyrics.value = [];
  currentLineIndex.value = -1;
  lyricsAbort = new AbortController();
  try {
    const data = await searchLyrics(newSong.title, newSong.artist, newSong.album);
    if (lyricsAbort.signal.aborted) return;
    if (data?.syncedLyrics) {
      lyrics.value = parseLRC(data.syncedLyrics);
    } else if (data?.plainLyrics) {
      lyrics.value = data.plainLyrics.split('\n').map((text, i) => ({ time: i * 5, text }));
    }
  } catch (e) {
    if (!lyricsAbort.signal.aborted) lyrics.value = [];
  } finally {
    if (!lyricsAbort.signal.aborted) loadingLyrics.value = false;
  }
}, { immediate: true });

watch(() => props.currentTime, (time) => {
  if (!lyrics.value.length) return;
  const newIndex = getCurrentLyricIndex(lyrics.value, time);
  if (newIndex !== currentLineIndex.value) {
    currentLineIndex.value = newIndex;
    if (!isUserScrolling.value) scrollToActiveLine();
  }
});

watch(() => props.show, (val) => {
  if (!val) showNfcPanel.value = false;
  if (val) nextTick(() => scrollToActiveLine(false));
});

const scrollToActiveLine = (smooth = true) => {
  if (!lyricContainer.value || currentLineIndex.value === -1) return;
  const container = lyricContainer.value;
  const lines = container.querySelectorAll('.lyric-line');
  const activeLine = lines[currentLineIndex.value] as HTMLElement;
  if (activeLine) {
    const targetScroll = activeLine.offsetTop - container.offsetHeight / 2 + activeLine.offsetHeight / 2;
    container.scrollTo({ top: targetScroll, behavior: smooth ? 'smooth' : 'auto' });
  }
};

const handleUserScroll = () => {
  isUserScrolling.value = true;
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(() => { isUserScrolling.value = false; }, 2500);
};

const seekToLyric = (time: number) => emit('seek', time);

const handleLyricClick = (time: number, index: number) => {
  seekToLyric(time);
  // 触发点击闪烁动画
  clickedLineIndex.value = index;
  if (clickFlashTimer) clearTimeout(clickFlashTimer);
  clickFlashTimer = setTimeout(() => { clickedLineIndex.value = -1; }, 400);
};

// --- AI 歌词翻译 ---
const toggleTranslation = async () => {
  if (showTranslation.value) {
    showTranslation.value = false
    return
  }
  if (translatedTexts.value.length > 0) {
    showTranslation.value = true
    return
  }
  if (!lyrics.value.length) return
  const texts = lyrics.value.map(l => l.text)
  translatedTexts.value = await translateLyrics(texts, 'zh')
  showTranslation.value = true
}

// --- AI 推荐面板 ---
const openAiRecommend = async () => {
  showAiRecommendPanel.value = true
  if (props.song) {
    await fetchRecommendations(props.song.fingerprint, songsStore.songs)
  }
}

const playAiRecommendSong = (song: Song) => {
  songsStore.setCurrentSong(song)
}

// --- AI 标签（切歌时自动生成 mock） ---
watch(() => props.song, async (newSong) => {
  if (!newSong) { aiTags.value = null; return }
  // Mock 标签生成（延迟模拟 API 调用）
  const genres = ['Pop', 'Rock', 'R&B', 'Electronic', 'Jazz', 'Classical', 'Hip-Hop']
  const moods = ['energetic', 'calm', 'neutral'] as const
  await new Promise(resolve => setTimeout(resolve, 500))
  aiTags.value = {
    genre: genres[hashString(newSong.fingerprint) % genres.length],
    mood: moods[hashString(newSong.fingerprint + 'mood') % moods.length]
  }
})


onBeforeUnmount(() => {
  if (scrollTimer) {
    clearTimeout(scrollTimer);
    scrollTimer = null;
  }
  if (clickFlashTimer) {
    clearTimeout(clickFlashTimer);
    clickFlashTimer = null;
  }
});

const dynamicBg = computed(() => {
  const colors = [['#4a148c', '#1a237e'], ['#004d40', '#006064'], ['#1a1a1a', '#333333']];
  const idx = props.song ? hashString(props.song.fingerprint) % colors.length : 0;
  return { background: `linear-gradient(135deg, ${colors[idx][0]}ee 0%, ${colors[idx][1]}ee 100%)` };
});

const coverStyle = computed(() => {
  if (coverUrl.value) {
    return { backgroundImage: `url(${coverUrl.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const colors = [['#ff9a9e', '#fecfef'], ['#a1c4fd', '#c2e9fb'], ['#84fab0', '#8fd3f4']];
  const idx = props.song ? hashString(props.song.fingerprint) % colors.length : 0;
  return { background: `linear-gradient(135deg, ${colors[idx][0]}, ${colors[idx][1]})` };
});

const { coverUrl } = useCover(computed(() => props.song));
const hasRealCover = computed(() => !!coverUrl.value);
</script>

<style scoped>
.player-detail-wrapper {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 全屏模糊背景 */
.page-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(15px) brightness(0.8);
  z-index: -1;
  transition: all 0.5s ease;
}

.player-detail-card {
  position: fixed;
  bottom: 125px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 1100px;
  height: calc(100vh - 180px);
  overflow: hidden;
  color: white;
  display: flex;
  flex-direction: column;
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 40px 100px rgba(0, 0, 0, 0.7);
  z-index: 3001;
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
  background: none; border: none; color: rgba(255, 255, 255, 0.5);
  font-size: 22px; cursor: pointer; transition: 0.3s;
}
.close-btn:hover { transform: translateY(3px); color: white; }

.header-actions { display: flex; align-items: center; gap: 12px; }

.karaoke-btn {
  background: none; border: none; color: rgba(255, 255, 255, 0.4);
  font-size: 18px; cursor: pointer; transition: 0.3s;
  padding: 6px; border-radius: 8px;
}
.karaoke-btn:hover { color: rgba(255, 255, 255, 0.8); }
.karaoke-btn.active { color: #ff6b6b; background: rgba(255, 107, 107, 0.15); }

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
  overflow: hidden;
}

.cover-section { display: flex; flex-direction: column; align-items: center; }
.vinyl-record {
  width: 320px; height: 320px; background: #111; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; position: relative;
  box-shadow: 0 15px 45px rgba(0, 0, 0, 0.4); border: 8px solid rgba(255, 255, 255, 0.05);
}
.vinyl-cover { width: 200px; height: 200px; border-radius: 50%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.vinyl-cover i { font-size: 60px; color: white; }
.is-playing { animation: rotate 20s linear infinite; }
@keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

.song-meta { margin-top: 30px; text-align: center; }
.song-title { font-size: 26px; margin-bottom: 6px; }
.song-artist { font-size: 16px; color: rgba(255, 255, 255, 0.5); }

.lyrics-section {
  height: 90%;
  max-height: 100%;
  overflow-y: auto;
  position: relative;
  padding: 0 20px;
  mask-image: linear-gradient(to bottom, transparent 0%, black 20%, black 80%, transparent 100%);
  scrollbar-width: none;
}
.lyrics-section::-webkit-scrollbar { display: none; }

.lyrics-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  color: rgba(255, 255, 255, 0.4);
}
.lyrics-status i { font-size: 32px; }
.lyrics-status span { font-size: 16px; font-weight: 500; }
.no-lyrics { opacity: 0.6; }
.sub-hint { font-size: 13px; color: rgba(255, 255, 255, 0.3); margin: 0; }

.lyrics-list { display: flex; flex-direction: column; }
.lyric-spacer { height: 160px; }
.lyric-line-wrapper {
  cursor: pointer;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  border-radius: 8px;
  padding: 0 8px;
}
.lyric-line-wrapper:active {
  transform: scale(0.97);
}
.lyric-line-wrapper.click-flash {
  animation: lyric-click-pulse 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes lyric-click-pulse {
  0% { transform: scale(1); background: transparent; }
  30% { transform: scale(1.04); background: rgba(255, 107, 107, 0.12); }
  100% { transform: scale(1); background: transparent; }
}
.lyric-line {
  height: 44px; line-height: 44px; font-size: 18px;
  color: rgba(255, 255, 255, 0.3); transition: all 0.4s;
  text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.lyric-line.active { color: white; font-size: 22px; font-weight: 700; text-shadow: 0 0 15px rgba(255, 255, 255, 0.3); }

/* 卡拉OK模式：逐字填充效果 */
.lyric-line.karaoke {
  --progress: 0;
  background: linear-gradient(
    90deg,
    #ff6b6b 0%,
    #ff9b9b calc(var(--progress) * 100%),
    rgba(255, 255, 255, 0.3) calc(var(--progress) * 100%),
    rgba(255, 255, 255, 0.3) 100%
  );
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
  text-shadow: none;
}

.detail-footer { height: 80px; display: flex; align-items: center; justify-content: center; }
.action-row { display: flex; gap: 40px; }
.action-btn {
  background: none; border: none; color: rgba(255, 255, 255, 0.5);
  font-size: 20px; cursor: pointer; transition: 0.3s;
}
.action-btn:hover { color: white; transform: scale(1.1); }
.action-btn.active { color: #ff6b6b; }

/* 过渡动画 */
.fade-enter-active, .fade-leave-active { transition: opacity 0.5s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.slide-up-enter-active, .slide-up-leave-active { transition: all 0.6s cubic-bezier(0.23, 1, 0.32, 1); }
.slide-up-enter-from, .slide-up-leave-to { transform: translateX(-50%) translateY(110%); opacity: 0; }
.slide-up-enter-to, .slide-up-leave-from { transform: translateX(-50%) translateY(0); opacity: 1; }

@media (max-width: 900px) {
  .detail-body { grid-template-columns: 1fr; gap: 20px; }
  .vinyl-record { width: 200px; height: 200px; }
  .lyrics-section { height: 300px; }
}

/* 音频可视化 */
.visualizer-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.visualizer-canvas {
  width: 100%;
  max-width: 400px;
  height: 120px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.2);
}

.visualizer-btn, .visualizer-mode-btn {
  background: none; border: none; color: rgba(255, 255, 255, 0.4);
  font-size: 18px; cursor: pointer; transition: 0.3s;
  padding: 6px; border-radius: 8px;
}
.visualizer-btn:hover, .visualizer-mode-btn:hover { color: rgba(255, 255, 255, 0.8); }
.visualizer-btn.active { color: #a5d8ff; background: rgba(165, 216, 255, 0.15); }

/* --- AI 歌词翻译 --- */
.lyrics-toolbar {
  display: flex;
  justify-content: flex-end;
  padding: 0 4px 8px;
}

.translate-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  cursor: pointer;
  padding: 4px 12px;
  border-radius: 14px;
  transition: all 0.3s;
}

.translate-btn:hover {
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.14);
}

.translate-btn.active {
  color: #a5d8ff;
  background: rgba(165, 216, 255, 0.12);
  border-color: rgba(165, 216, 255, 0.25);
}

.translate-btn.loading {
  pointer-events: none;
  opacity: 0.6;
}

.lyric-translation {
  font-size: 13px;
  line-height: 20px;
  color: rgba(255, 255, 255, 0.25);
  padding-bottom: 4px;
  transition: all 0.4s;
}

.lyric-translation.active {
  color: rgba(165, 216, 255, 0.55);
  font-size: 14px;
}

/* --- AI 标签 --- */
.ai-tags {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  justify-content: center;
}

.ai-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.genre-tag {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.mood-energetic {
  background: rgba(255, 82, 82, 0.15);
  color: #ff6b6b;
  border: 1px solid rgba(255, 82, 82, 0.25);
}

.mood-calm {
  background: rgba(100, 181, 246, 0.15);
  color: #64b5f6;
  border: 1px solid rgba(100, 181, 246, 0.25);
}

.mood-neutral {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

/* --- AI 推荐按钮 --- */
.ai-recommend-btn.active {
  color: #a5d8ff;
}

/* --- AI 推荐面板 --- */
.ai-recommend-panel {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(20, 20, 20, 0.95);
  backdrop-filter: blur(20px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px 20px 0 0;
  padding: 20px;
  z-index: 10;
  max-height: 60vh;
  overflow-y: auto;
}

.ai-recommend-loading,
.ai-recommend-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 30px 0;
  color: rgba(255, 255, 255, 0.4);
  font-size: 14px;
}

.ai-recommend-loading i {
  font-size: 24px;
}

.ai-recommend-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ai-recommend-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: all 0.25s;
}

.ai-recommend-item:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateX(4px);
}

.ai-rec-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.ai-rec-title {
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ai-rec-artist {
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
}

.ai-rec-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  margin-left: 16px;
  flex-shrink: 0;
}

.ai-rec-score {
  color: #a5d8ff;
  font-size: 14px;
  font-weight: 700;
}

.ai-rec-reason {
  color: rgba(255, 255, 255, 0.3);
  font-size: 11px;
}

/* NFC 碰一碰分享面板 */
.nfc-panel-wrapper {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(20, 20, 20, 0.95);
  backdrop-filter: blur(20px);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px 20px 0 0;
  padding: 20px;
  z-index: 10;
  max-height: 60vh;
  overflow-y: auto;
}

.nfc-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  color: white;
  font-size: 16px;
  font-weight: 600;
}

.close-nfc-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 6px;
  font-size: 18px;
  transition: color 0.2s;
}

.close-nfc-btn:hover {
  color: white;
}

.nfc-slide-up-enter-active,
.nfc-slide-up-leave-active {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s;
}

.nfc-slide-up-enter-from,
.nfc-slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
</style>
