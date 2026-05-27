<template>
  <div class="fm-page" :style="pageBackground">
    <div class="dynamic-bg"></div>
    <div class="overlay"></div>

    <BaseLayout backgroundColor="transparent" width="100%" padding="0">
      <div class="fm-container">

        <!-- 顶部导航栏 -->
        <nav class="fm-nav">
          <div class="nav-tabs">
            <div
              v-for="tab in tabs"
              :key="tab.id"
              class="nav-tab"
              :class="{ active: activeModule === tab.id }"
              @click="activeModule = tab.id"
            >
              <i :class="tab.icon"></i>
              <span>{{ tab.name }}</span>
            </div>
          </div>
        </nav>

        <!-- 内容区 -->
        <div class="fm-content">
          <FMScene
            v-if="activeModule === 'scene'"
            :scenes="scenes"
            :currentScene="currentScene"
            :isPlaying="isCurrentScenePlaying"
            @update:scene="switchScene"
            @toggle-play="toggleScenePlay"
          />

          <FMLofi
            v-if="activeModule === 'lofi'"
            @play="playLofi"
          />

          <FMPodcast
            v-if="activeModule === 'podcast'"
            @play="playPodcast"
          />
        </div>

      </div>
    </BaseLayout>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import BaseLayout from '@/components/BaseLayout.vue';
import FMScene from '@/components/fm/FMScene.vue';
import FMLofi from '@/components/fm/FMLofi.vue';
import FMPodcast from '@/components/fm/FMPodcast.vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const songsStore = useSongsStore();
const activeModule = ref<'scene' | 'lofi' | 'podcast'>('scene');

const tabs = [
  { id: 'scene' as const, name: '沉浸场景', icon: 'fa-solid fa-wand-magic-sparkles' },
  { id: 'lofi' as const, name: 'Lo-fi Radio', icon: 'fa-solid fa-mug-hot' },
  { id: 'podcast' as const, name: '播客精选', icon: 'fa-solid fa-microphone-lines' }
];

const scenes = [
  { id: 'rainy', name: '深夜雨声', icon: 'fa-solid fa-cloud-showers-heavy', color: '#1a2a6c', url: 'https://assets.mixkit.co/active_storage/sfx/2431/2431-preview.mp3', description: '窗外的雨滴，是深夜里最温柔的陪伴。' },
  { id: 'cafe', name: '午后咖啡馆', icon: 'fa-solid fa-mug-saucer', color: '#b97043', url: 'https://www.soundjay.com/ambient/sounds/restaurant-ambience-1.mp3', description: '研磨机的声响，交织成忙碌而悠闲的旋律。' },
  { id: 'forest', name: '晨曦森林', icon: 'fa-solid fa-tree', color: '#2d5a27', url: 'https://www.soundjay.com/nature/sounds/forest-birds-1.mp3', description: '鸟鸣与微风，带你逃离城市的喧嚣。' },
  { id: 'library', name: '沉静书房', icon: 'fa-solid fa-book-open', color: '#483d8b', url: 'https://www.soundjay.com/ambient/sounds/library-ambience-1.mp3', description: '翻书的沙沙声，让思绪在文字间沉淀。' }
];

const currentScene = ref(scenes[0]);

const isCurrentScenePlaying = computed(() => {
  return songsStore.currentSong?.url === currentScene.value.url && songsStore.isPlaying;
});

const pageBackground = computed(() => {
  let baseColor = '#121212';
  if (activeModule.value === 'scene') {
    baseColor = currentScene.value.color;
  } else if (activeModule.value === 'lofi') {
    baseColor = '#4a148c'; // 深紫色
  } else if (activeModule.value === 'podcast') {
    baseColor = '#006064'; // 深青色
  }
  
  return {
    background: `radial-gradient(circle at center, ${baseColor}cc 0%, #0a0a0a 100%)`
  };
});

interface Scene {
  id: string;
  name: string;
  icon: string;
  color: string;
  url: string;
  description: string;
}

interface StreamInfo {
  name: string;
  url: string;
}

interface PodcastInfo {
  title: string;
  author: string;
  audioUrl?: string;
  url?: string;
}

const switchScene = (scene: Scene) => {
  currentScene.value = scene;
  if (songsStore.isPlaying) toggleScenePlay();
};

const toggleScenePlay = () => {
  if (isCurrentScenePlaying.value) {
    songsStore.togglePlay();
  } else {
    const sceneSong: Song = {
      title: currentScene.value.name,
      artist: '氛围空间',
      url: currentScene.value.url,
      filename: `scene-${currentScene.value.id}.mp3`,
      fingerprint: `fm-scene-${currentScene.value.id}`,
      created_at: new Date().toISOString(),
      album: 'Musio FM',
      size: null,
      format: 'mp3',
    };
    songsStore.setCurrentSong(sceneSong);
  }
};

const playLofi = (stream: StreamInfo) => {
  const lofiSong: Song = {
    title: stream.name,
    artist: 'Lofi Radio',
    url: stream.url,
    filename: 'lofi.mp3',
    fingerprint: `lofi-${stream.name.replace(/\s+/g, '-').toLowerCase()}`,
    created_at: new Date().toISOString(),
    album: 'Live Stream',
    size: null,
    format: 'mp3',
  };
  songsStore.setCurrentSong(lofiSong);
};

const playPodcast = (podcast: PodcastInfo) => {
  if (podcast.audioUrl || podcast.url) {
    const podcastSong: Song = {
      title: podcast.title,
      artist: podcast.author,
      url: podcast.audioUrl || podcast.url,
      filename: 'podcast.mp3',
      fingerprint: `podcast-${podcast.title.replace(/\s+/g, '-').toLowerCase()}`,
      created_at: new Date().toISOString(),
      album: 'Podcast',
      size: null,
      format: 'mp3',
    };
    songsStore.setCurrentSong(podcastSong);
  }
};
</script>

<style scoped>
.fm-page {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
  overflow: hidden;
  display: flex;
  transition: all 1s ease;
}

.dynamic-bg {
  position: absolute;
  inset: 0;
  opacity: 0.15;
  filter: blur(80px);
  z-index: -1;
}

.overlay {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, transparent 20%, rgba(0,0,0,0.4) 100%);
  pointer-events: none;
}

.fm-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  height: calc(100vh - 100px);
  display: flex;
  flex-direction: column;
  padding: 20px 40px 40px;
}

/* 顶部导航栏 */
.fm-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 40px;
  padding: 16px 0;
  margin-bottom: 40px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.nav-tabs {
  display: flex;
  gap: 8px;
  background: rgba(255, 255, 255, 0.05);
  padding: 6px;
  border-radius: 16px;
}

.nav-tab {
  padding: 10px 24px;
  border-radius: 12px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.nav-tab:hover {
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.08);
}

.nav-tab.active {
  color: white;
  background: rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.nav-tab i {
  font-size: 16px;
}

/* 内容区 */
.fm-content {
  flex: 1;
  animation: fadeIn 0.4s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 768px) {
  .fm-nav {
    flex-direction: column;
    gap: 16px;
  }
  .nav-tabs {
    width: 100%;
    justify-content: center;
  }
  .nav-tab {
    padding: 8px 16px;
    font-size: 13px;
  }
}
</style>
