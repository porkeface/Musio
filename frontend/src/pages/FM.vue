<template>
  <div class="fm-page" :style="pageBackground">
    <!-- 背景层：用于营造氛围 -->
    <div class="dynamic-bg" :class="currentScene.id"></div>
    <div class="overlay"></div>

    <BaseLayout backgroundColor="transparent" width="100%" padding="0">
      <div class="fm-container">
        <!-- 场景切换器 -->
        <div class="scene-switcher">
          <div 
            v-for="scene in scenes" 
            :key="scene.id" 
            class="scene-item"
            :class="{ active: currentScene.id === scene.id }"
            @click="switchScene(scene)"
          >
            <i :class="scene.icon"></i>
            <span>{{ scene.name }}</span>
          </div>
        </div>

        <!-- 中心播放区 -->
        <div class="fm-main">
          <div class="visual-center">
            <div class="visual-orb" :class="{ playing: songsStore.isPlaying }">
              <i :class="currentScene.icon"></i>
              <div class="pulse-ring"></div>
              <div class="pulse-ring delay-1"></div>
            </div>
            <div class="scene-info">
              <h1 class="scene-title">{{ currentScene.name }}</h1>
              <p class="scene-desc">{{ currentScene.description }}</p>
            </div>
          </div>

          <!-- 功能分类区 -->
          <div class="fm-categories">
            <div class="category-card" @click="playLofi">
              <div class="card-icon"><i class="fa-solid fa-mug-hot"></i></div>
              <div class="card-text">
                <h3>Lo-fi Radio</h3>
                <p>24/7 低保真节奏</p>
              </div>
              <i class="fa-solid fa-circle-play"></i>
            </div>
            
            <div class="category-card" @click="playPodcast">
              <div class="card-icon"><i class="fa-solid fa-microphone-lines"></i></div>
              <div class="card-text">
                <h3>播客精选</h3>
                <p>深度对话与故事</p>
              </div>
              <i class="fa-solid fa-circle-play"></i>
            </div>
          </div>
        </div>
      </div>
    </BaseLayout>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import BaseLayout from '@/components/BaseLayout.vue';
import { useSongsStore } from '@/store/songs';

const songsStore = useSongsStore();

const scenes = [
  { 
    id: 'rainy', 
    name: '深夜雨声', 
    icon: 'fa-solid fa-cloud-showers-heavy', 
    color: '#1a2a6c',
    description: '窗外的雨滴，是深夜里最温柔的陪伴。'
  },
  { 
    id: 'cafe', 
    name: '午后咖啡馆', 
    icon: 'fa-solid fa-cup-tostadas', 
    color: '#b97043',
    description: '研磨机的声响，交织成忙碌而悠闲的旋律。'
  },
  { 
    id: 'forest', 
    name: '晨曦森林', 
    icon: 'fa-solid fa-tree', 
    color: '#2d5a27',
    description: '鸟鸣与微风，带你逃离城市的喧嚣。'
  },
  { 
    id: 'library', 
    name: '沉静书房', 
    icon: 'fa-solid fa-book-open', 
    color: '#483d8b',
    description: '翻书的沙沙声，让思绪在文字间沉淀。'
  }
];

const currentScene = ref(scenes[0]);

const pageBackground = computed(() => {
  return {
    background: `radial-gradient(circle at center, ${currentScene.value.color}ee 0%, #0a0a0a 100%)`
  };
});

const switchScene = (scene: any) => {
  currentScene.value = scene;
  // 这里可以扩展播放对应的白噪音
};

const playLofi = () => {
  alert('正在连接 Lo-fi 24/7 频道...');
};

const playPodcast = () => {
  alert('正在获取最新播客列表...');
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
  opacity: 0.2;
  filter: blur(50px);
  z-index: -1;
}

.overlay {
  position: absolute;
  inset: 0;
  background: url('https://www.transparenttextures.com/patterns/carbon-fibre.png');
  opacity: 0.1;
  pointer-events: none;
}

.fm-container {
  width: 100%;
  height: calc(100vh - 100px);
  display: flex;
  flex-direction: column;
  padding-top: 80px;
}

/* 场景切换器 */
.scene-switcher {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 50px;
  padding: 0 20px;
}

.scene-item {
  padding: 10px 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.scene-item:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateY(-2px);
}

.scene-item.active {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.3);
  color: white;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
}

/* 中心播放区 */
.fm-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 60px;
}

.visual-center {
  text-align: center;
}

.visual-orb {
  width: 200px;
  height: 200px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 30px;
  position: relative;
  transition: all 0.5s ease;
}

.visual-orb i {
  font-size: 60px;
  color: white;
  z-index: 2;
  text-shadow: 0 0 20px rgba(255,255,255,0.3);
}

.pulse-ring {
  position: absolute;
  inset: -10px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  opacity: 0;
}

.visual-orb.playing .pulse-ring {
  animation: pulse 3s infinite linear;
}

.pulse-ring.delay-1 {
  animation-delay: 1.5s !important;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 0.5; }
  100% { transform: scale(1.5); opacity: 0; }
}

.scene-title {
  font-size: 32px;
  font-weight: 700;
  margin-bottom: 12px;
  color: white;
}

.scene-desc {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.5);
  max-width: 400px;
}

/* 分类卡片 */
.fm-categories {
  display: flex;
  gap: 30px;
  width: 100%;
  max-width: 800px;
  padding: 0 20px;
}

.category-card {
  flex: 1;
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.category-card:hover {
  background: rgba(255, 255, 255, 0.15);
  transform: translateY(-5px);
  border-color: rgba(255, 255, 255, 0.2);
}

.card-icon {
  width: 50px;
  height: 50px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: white;
}

.card-text {
  flex: 1;
}

.card-text h3 {
  font-size: 18px;
  margin-bottom: 4px;
  color: white;
}

.card-text p {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.category-card > i {
  font-size: 24px;
  color: rgba(255, 255, 255, 0.3);
  transition: all 0.3s;
}

.category-card:hover > i {
  color: #ff9b9b;
  transform: scale(1.2);
}

@media (max-width: 768px) {
  .fm-categories {
    flex-direction: column;
  }
  .scene-switcher {
    flex-wrap: wrap;
  }
}
</style>
