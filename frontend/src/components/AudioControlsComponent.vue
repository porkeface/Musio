<template>
  <footer class="player-bar" :class="{ 'has-song': !!songsStore.currentSong }">
    <audio
      id="audio-player"
      ref="audioPlayer"
      :src="songsStore.currentSongUrl"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoadedMetadata"
      @ended="onPlaybackEnded"
      @error="onAudioError"
    ></audio>

    <div class="player-content" v-if="songsStore.currentSong">
      <!-- 左侧：歌曲信息 (点击打开详情页) -->
      <div class="song-info" @click="showDetail = true">
        <div class="mini-cover" :style="getCoverStyle(songsStore.currentSong)">
          <i class="fa-solid fa-music"></i>
        </div>
        <div class="text-info">
          <div class="title">{{ songsStore.currentSong.title }}</div>
          <div class="artist">{{ songsStore.currentSong.artist }}</div>
        </div>
        <button class="like-btn" aria-label="喜欢" @click.stop="songsStore.toggleLike(songsStore.currentSong.fingerprint)">
          <i :class="songsStore.likedSet[songsStore.currentSong.fingerprint] ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
        </button>
      </div>

      <!-- 中间：播放控制 & 进度条 -->
      <div class="main-controls">
        <div class="button-group">
          <button class="mode-btn" aria-label="播放模式" @click="songsStore.togglePlayMode" :title="playModeTitle">
            <i :class="playModeIcon"></i>
          </button>
          <button class="nav-btn" aria-label="上一首" @click="songsStore.playPrev">
            <i class="fa-solid fa-backward-step"></i>
          </button>
          <button class="play-pause-btn" aria-label="播放/暂停" @click="songsStore.togglePlay">
            <i :class="songsStore.isPlaying ? 'fa-solid fa-pause' : 'fa-solid fa-play'"></i>
          </button>
          <button class="nav-btn" aria-label="下一首" @click="songsStore.playNext">
            <i class="fa-solid fa-forward-step"></i>
          </button>
          <div class="volume-container">
            <i class="fa-solid fa-volume-high"></i>
            <div class="volume-slider-wrapper">
              <input type="range" min="0" max="1" step="0.01" v-model="volume" class="volume-slider" aria-label="音量" />
            </div>
          </div>
          <button class="queue-btn" aria-label="播放队列" @click="songsStore.toggleQueuePanel" title="播放队列">
            <i class="fa-solid fa-list-ul"></i>
          </button>
          <div class="sleep-timer-wrapper">
            <button
              class="timer-btn"
              :class="{ active: isActive }"
              @click.stop="showTimerMenu = !showTimerMenu"
              :title="isActive ? `睡眠定时: ${formattedTime}` : '睡眠定时'"
            >
              <i class="fa-solid fa-moon"></i>
              <span v-if="isActive" class="timer-badge">{{ formattedTime }}</span>
            </button>
            <Transition name="fade">
              <div v-if="showTimerMenu" class="timer-menu">
                <div v-if="isActive" class="timer-option cancel" @click="stopTimer(); showTimerMenu = false">
                  <i class="fa-solid fa-xmark"></i>
                  <span>取消定时</span>
                </div>
                <div
                  v-for="opt in timerOptions"
                  :key="opt.minutes"
                  class="timer-option"
                  @click="handleSleepTimer(opt.minutes)"
                >
                  <i class="fa-solid fa-clock"></i>
                  <span>{{ opt.label }}</span>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <div class="progress-container">
          <span class="time-label">{{ formatTime(isDragging ? dragTime : currentTime) }}</span>
          <div
            class="progress-bar-bg"
            ref="progressBar"
            @click="seek"
            @mousedown="onDragStart"
            @touchstart.prevent="onDragStart"
          >
            <div class="progress-bar-fill" :style="{ width: (isDragging ? dragPercent : progressPercent) + '%' }">
              <div class="progress-handle" :class="{ visible: isDragging }"></div>
            </div>
            <Transition name="tooltip-fade">
              <div v-if="isDragging" class="time-tooltip" :style="{ left: (isDragging ? dragPercent : progressPercent) + '%' }">
                {{ formatTime(dragTime) }}
              </div>
            </Transition>
          </div>
          <span class="time-label">{{ formatTime(duration) }}</span>
        </div>
      </div>
    </div>

    <div class="no-song-hint" v-else>
      <i class="fa-solid fa-compact-disc"></i>
      选择一首歌曲开始享受音乐
    </div>
  </footer>

  <!-- 使用 Teleport 将详情页挂载到 body，确保其 z-index 全局生效 -->
  <Teleport to="body">
    <PlayerDetail
      :show="showDetail"
      :song="songsStore.currentSong"
      :isPlaying="songsStore.isPlaying"
      :currentTime="currentTime"
      @close="showDetail = false"
      @seek="onSeek"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue';
import { useSongsStore } from '@/store/songs';
import PlayerDetail from './PlayerDetail.vue';
import type { Song } from '@/types/song';
import { hashString } from '@/utils/hashString';
import { useCover } from '@/composables/useCover';
import { useSleepTimer } from '@/composables/useSleepTimer';
import { useToast } from '@/composables/useToast';

const { info: toastInfo } = useToast();

const audioPlayer = ref<HTMLAudioElement | null>(null);
const progressBar = ref<HTMLElement | null>(null);
const songsStore = useSongsStore();
const { coverUrl } = useCover(computed(() => songsStore.currentSong));

const currentTime = ref(0);
const duration = ref(0);
const VOLUME_KEY = 'musio_volume';
const volume = ref(parseFloat(localStorage.getItem(VOLUME_KEY) || '0.7'));
const showDetail = ref(false);
let playTimeoutId: ReturnType<typeof setTimeout> | null = null;

// 睡眠定时器
const { formattedTime, isActive, start: startTimer, stop: stopTimer } = useSleepTimer();
const showTimerMenu = ref(false);
const timerOptions = [
  { label: '15 分钟', minutes: 15 },
  { label: '30 分钟', minutes: 30 },
  { label: '45 分钟', minutes: 45 },
  { label: '60 分钟', minutes: 60 },
  { label: '90 分钟', minutes: 90 },
];

// 计算属性
const progressPercent = computed(() => {
  return duration.value ? (currentTime.value / duration.value) * 100 : 0;
});

const playModeIcon = computed(() => {
  switch (songsStore.playMode) {
    case 'loop': return 'fa-solid fa-arrows-rotate';
    case 'random': return 'fa-solid fa-shuffle';
    default: return 'fa-solid fa-repeat';
  }
});

const playModeTitle = computed(() => {
  switch (songsStore.playMode) {
    case 'loop': return '单曲循环';
    case 'random': return '随机播放';
    default: return '列表循环';
  }
});

// 方法
const formatTime = (seconds: number) => {
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
};

const getCoverStyle = (song: Song) => {
  if (coverUrl.value) {
    return { backgroundImage: `url(${coverUrl.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const colors = [['#ff9a9e', '#fecfef'], ['#a1c4fd', '#c2e9fb'], ['#84fab0', '#8fd3f4'], ['#fccb90', '#d57eeb'], ['#e0c3fc', '#8ec5fc']];
  const colorIdx = hashString(song.fingerprint) % colors.length;
  return { background: `linear-gradient(135deg, ${colors[colorIdx][0]}, ${colors[colorIdx][1]})` };
};

const onTimeUpdate = () => {
  if (audioPlayer.value) {
    currentTime.value = audioPlayer.value.currentTime;
  }
};

const onLoadedMetadata = () => {
  if (audioPlayer.value) {
    duration.value = audioPlayer.value.duration;
  }
};

const onAudioError = () => {
  songsStore.isPlaying = false;
};

const onPlaybackEnded = () => {
  if (songsStore.playMode === 'loop') {
    if (audioPlayer.value) {
      audioPlayer.value.currentTime = 0;
      audioPlayer.value.play().catch(() => {});
    }
  } else {
    songsStore.playNext();
  }
};

const seek = (e: MouseEvent) => {
  if (progressBar.value && audioPlayer.value) {
    const rect = progressBar.value.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percent = Math.max(0, Math.min(1, x / rect.width));
    audioPlayer.value.currentTime = percent * duration.value;
  }
};

// --- 进度条拖拽 ---
const isDragging = ref(false);
const dragPercent = ref(0);
const dragTime = computed(() => (dragPercent.value / 100) * duration.value);

const getPercentFromEvent = (e: MouseEvent | TouchEvent): number => {
  if (!progressBar.value) return 0;
  const rect = progressBar.value.getBoundingClientRect();
  const clientX = 'touches' in e ? e.touches[0]?.clientX ?? e.changedTouches[0]?.clientX ?? 0 : e.clientX;
  const x = clientX - rect.left;
  return Math.max(0, Math.min(100, (x / rect.width) * 100));
};

const onDragStart = (e: MouseEvent | TouchEvent) => {
  if (!audioPlayer.value || !progressBar.value) return;
  isDragging.value = true;
  dragPercent.value = getPercentFromEvent(e);

  const onDragMove = (ev: MouseEvent | TouchEvent) => {
    ev.preventDefault();
    dragPercent.value = getPercentFromEvent(ev);
  };

  const onDragEnd = () => {
    isDragging.value = false;
    if (audioPlayer.value) {
      audioPlayer.value.currentTime = (dragPercent.value / 100) * duration.value;
    }
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup', onDragEnd);
    document.removeEventListener('touchmove', onDragMove);
    document.removeEventListener('touchend', onDragEnd);
  };

  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', onDragEnd);
  document.addEventListener('touchmove', onDragMove, { passive: false });
  document.addEventListener('touchend', onDragEnd);
};

const onSeek = (time: number) => {
  if (audioPlayer.value) {
    audioPlayer.value.currentTime = time;
  }
};

// 睡眠定时器操作
const handleSleepTimer = (minutes: number) => {
  const audioEl = document.getElementById('audio-player') as HTMLAudioElement;
  if (!audioEl) return;

  startTimer(minutes, () => {
    // 5 秒内渐弱然后暂停
    const fadeSteps = 50;
    const fadeInterval = 100;
    const originalVolume = audioEl.volume;
    const volumeStep = originalVolume / fadeSteps;
    let step = 0;
    const fadeId = setInterval(() => {
      step++;
      audioEl.volume = Math.max(0, audioEl.volume - volumeStep);
      if (step >= fadeSteps) {
        clearInterval(fadeId);
        audioEl.pause();
        // 恢复音量到 fade 前的值，同步到 ref
        audioEl.volume = originalVolume;
        volume.value = originalVolume;
      }
    }, fadeInterval);
  });
  showTimerMenu.value = false;
};

const onTimerClickOutside = (e: MouseEvent) => {
  const target = e.target as HTMLElement;
  if (!target.closest('.sleep-timer-wrapper')) {
    showTimerMenu.value = false;
  }
};

// 监听
let isSongLoading = false; // 切歌进行中，跳过 isPlaying watcher 的 tryPlay
let audioUnlocked = false; // 音频上下文已解锁，后续 play() 不会被浏览器阻止
let unlockCtx: AudioContext | null = null;

// 在用户首次交互时解锁音频上下文，确保后续自动切歌不被浏览器阻止
const unlockAudio = () => {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    unlockCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    unlockCtx.resume();
    // 播放一个静音 buffer 来解锁音频系统
    const buffer = unlockCtx.createBuffer(1, 1, 22050);
    const source = unlockCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(unlockCtx.destination);
    source.start(0);
  } catch { /* 静默失败 */ }
};

document.addEventListener('click', unlockAudio, { once: true });
document.addEventListener('touchstart', unlockAudio, { once: true });
document.addEventListener('keydown', unlockAudio, { once: true });

// 尝试播放，如果被浏览器阻止则等待用户交互后自动恢复
const tryPlay = () => {
  if (!audioPlayer.value) return;
  // 如果音频已解锁，先恢复 AudioContext
  if (unlockCtx?.state === 'suspended') {
    unlockCtx.resume();
  }
  audioPlayer.value.play().catch(() => {
    // 自动播放被阻止，等待用户第一次交互后自动播放
    songsStore.isPlaying = false;
    toastInfo('点击任意处开始播放');
    const resume = () => {
      unlockAudio(); // 确保解锁
      document.removeEventListener('click', resume);
      document.removeEventListener('touchstart', resume);
      document.removeEventListener('keydown', resume);
      if (audioPlayer.value && songsStore.currentSong) {
        songsStore.isPlaying = true;
        audioPlayer.value.play().catch(() => {});
      }
    };
    document.addEventListener('click', resume, { once: true });
    document.addEventListener('touchstart', resume, { once: true });
    document.addEventListener('keydown', resume, { once: true });
  });
};

watch(() => songsStore.currentSong, (newSong) => {
  if (newSong && audioPlayer.value) {
    isSongLoading = true;
    audioPlayer.value.load();
    if (playTimeoutId) clearTimeout(playTimeoutId);
    // 等音频加载到可以播放的状态再调用 play
    const onCanPlay = () => {
      audioPlayer.value?.removeEventListener('canplay', onCanPlay);
      isSongLoading = false;
      tryPlay();
    };
    audioPlayer.value.addEventListener('canplay', onCanPlay);
    // 兜底：如果 canplay 事件已经触发过了（缓存），直接尝试播放
    playTimeoutId = setTimeout(() => {
      audioPlayer.value?.removeEventListener('canplay', onCanPlay);
      isSongLoading = false;
      tryPlay();
      playTimeoutId = null;
    }, 500);
  }
});

watch(() => songsStore.isPlaying, (playing) => {
  if (!audioPlayer.value || isSongLoading) return; // 切歌中，交给 currentSong watcher 处理
  if (playing) {
    tryPlay();
  } else {
    audioPlayer.value.pause();
  }
});

watch(volume, (newVol) => {
  if (audioPlayer.value) {
    audioPlayer.value.volume = newVol;
  }
  localStorage.setItem(VOLUME_KEY, String(newVol));
});

// 快捷键事件处理
const onSeekDelta = (e: Event) => {
  const delta = (e as CustomEvent).detail.delta;
  if (audioPlayer.value) {
    audioPlayer.value.currentTime = Math.max(0, Math.min(duration.value, audioPlayer.value.currentTime + delta));
  }
};

const onVolumeDelta = (e: Event) => {
  const delta = (e as CustomEvent).detail.delta;
  volume.value = Math.max(0, Math.min(1, volume.value + delta));
};

let lastNonZeroVolume = volume.value;
const onMuteToggle = () => {
  if (volume.value > 0) {
    lastNonZeroVolume = volume.value;
    volume.value = 0;
  } else {
    volume.value = lastNonZeroVolume || 0.7;
  }
};

const onClosePanel = () => {
  showDetail.value = false;
};

onMounted(() => {
  if (audioPlayer.value) {
    audioPlayer.value.volume = volume.value;
  }
  window.addEventListener('musio:seek', onSeekDelta);
  window.addEventListener('musio:volume', onVolumeDelta);
  window.addEventListener('musio:mute', onMuteToggle);
  window.addEventListener('musio:close-panel', onClosePanel);
  document.addEventListener('click', onTimerClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener('musio:seek', onSeekDelta);
  window.removeEventListener('musio:volume', onVolumeDelta);
  window.removeEventListener('musio:mute', onMuteToggle);
  window.removeEventListener('musio:close-panel', onClosePanel);
  document.removeEventListener('click', onTimerClickOutside);
  document.removeEventListener('click', unlockAudio);
  document.removeEventListener('touchstart', unlockAudio);
  document.removeEventListener('keydown', unlockAudio);
  if (unlockCtx) {
    unlockCtx.close().catch(() => {});
    unlockCtx = null;
  }
});

onBeforeUnmount(() => {
  if (playTimeoutId) {
    clearTimeout(playTimeoutId);
    playTimeoutId = null;
  }
});
</script>

<style scoped>
.player-bar {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 1100px;
  height: 80px;
  background: rgba(20, 20, 20, 0.7);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  z-index: 4000;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
}

.player-bar.has-song {
  height: 90px;
  background: rgba(28, 28, 28, 0.85);
}

.player-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  padding: 0 25px;
  gap: 30px;
}

/* 左侧：歌曲信息 */
.song-info {
  display: flex;
  align-items: center;
  gap: 15px;
  width: 250px;
  flex-shrink: 0;
  cursor: pointer;
  padding: 5px;
  border-radius: 12px;
  transition: background 0.3s;
}

.song-info:hover {
  background: rgba(255, 255, 255, 0.05);
}

.mini-cover {
  width: 54px;
  height: 54px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
}

.mini-cover i {
  color: rgba(255, 255, 255, 0.8);
  font-size: 20px;
}

.text-info {
  flex: 1;
  min-width: 0;
}

.title {
  color: white;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.artist {
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.like-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  font-size: 18px;
  transition: all 0.3s;
}

.like-btn:hover {
  color: #ff6b6b;
  transform: scale(1.1);
}

.like-btn .fa-solid {
  color: #ff6b6b;
}

/* 中间：控制区 */
.main-controls {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.button-group {
  display: flex;
  align-items: center;
  gap: 20px;
}

.play-pause-btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: white;
  border: none;
  color: black;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 12px rgba(255, 255, 255, 0.2);
}

.play-pause-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 18px rgba(255, 255, 255, 0.3);
}

.nav-btn, .mode-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.7);
  font-size: 18px;
  cursor: pointer;
  transition: all 0.3s;
}

.nav-btn:hover, .mode-btn:hover {
  color: white;
  transform: scale(1.1);
}

/* 进度条 */
.progress-container {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
}

.time-label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  width: 35px;
  font-family: monospace;
}

.progress-bar-bg {
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  cursor: pointer;
  position: relative;
  transition: height 0.2s;
}

.progress-bar-bg:hover {
  height: 6px;
}

.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #ff9b9b, #ff6b6b);
  border-radius: 2px;
  position: relative;
}

.progress-handle {
  position: absolute;
  right: -6px;
  top: 50%;
  transform: translateY(-50%);
  width: 12px;
  height: 12px;
  background: white;
  border-radius: 50%;
  opacity: 0;
  transition: opacity 0.2s;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
}

.progress-bar-bg:hover .progress-handle,
.progress-handle.visible {
  opacity: 1;
}

/* 时间气泡提示 */
.time-tooltip {
  position: absolute;
  top: -32px;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.85);
  color: white;
  font-size: 11px;
  font-family: monospace;
  padding: 3px 8px;
  border-radius: 6px;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.tooltip-fade-enter-active,
.tooltip-fade-leave-active {
  transition: opacity 0.15s;
}
.tooltip-fade-enter-from,
.tooltip-fade-leave-to {
  opacity: 0;
}

/* 音量控制 */
.volume-container {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
  margin-left: 10px;
}

.volume-container i {
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.volume-slider-wrapper {
  width: 80px;
}

.volume-slider {
  width: 100%;
  height: 4px;
  -webkit-appearance: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  outline: none;
}

.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 10px;
  height: 10px;
  background: white;
  border-radius: 50%;
  cursor: pointer;
}

/* 睡眠定时器 */
.sleep-timer-wrapper {
  position: relative;
}

.timer-btn {
  background: none;
  border: none;
  color: var(--text-muted, rgba(255, 255, 255, 0.5));
  font-size: 16px;
  cursor: pointer;
  padding: 6px;
  transition: 0.3s;
  position: relative;
}

.timer-btn:hover {
  color: var(--text-primary, white);
}

.timer-btn.active {
  color: #a5d8ff;
}

.timer-badge {
  position: absolute;
  top: -4px;
  right: -8px;
  font-size: 9px;
  background: rgba(165, 216, 255, 0.2);
  color: #a5d8ff;
  padding: 1px 4px;
  border-radius: 4px;
  font-family: monospace;
  white-space: nowrap;
}

.timer-menu {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: 8px;
  background: rgba(30, 30, 30, 0.95);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 6px;
  min-width: 140px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  z-index: 100;
}

.timer-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  color: var(--text-secondary, rgba(255, 255, 255, 0.6));
  font-size: 13px;
  transition: 0.2s;
}

.timer-option:hover {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text-primary, white);
}

.timer-option.cancel {
  color: #ff6b6b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  margin-bottom: 4px;
  padding-bottom: 10px;
}

.timer-option.cancel:hover {
  background: rgba(255, 107, 107, 0.1);
  color: #ff6b6b;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.no-song-hint {
  display: flex;
  align-items: center;
  gap: 12px;
  color: rgba(255, 255, 255, 0.3);
  font-size: 14px;
}

.no-song-hint i {
  font-size: 20px;
  animation: rotate 4s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.queue-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  cursor: pointer;
  padding: 6px;
  margin-left: 5px;
  transition: all 0.3s;
}

.queue-btn:hover {
  color: white;
  transform: scale(1.1);
}

@media (max-width: 768px) {
  .song-info { display: none; }
  .volume-container { display: none; }
  .player-bar { width: 95%; height: 70px; border-radius: 18px; }
}
</style>
