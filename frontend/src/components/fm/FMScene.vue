<template>
  <div class="fm-module scene-module">
    <!-- 场景切换器 -->
    <div class="scene-switcher">
      <div 
        v-for="scene in scenes" 
        :key="scene.id" 
        class="scene-item"
        :class="{ active: currentScene.id === scene.id }"
        @click="$emit('update:scene', scene)"
      >
        <i :class="scene.icon"></i>
        <span>{{ scene.name }}</span>
      </div>
    </div>

    <!-- 中心视觉 -->
    <div class="visual-center">
      <div class="visual-orb" :class="{ playing: isPlaying }">
        <i :class="currentScene.icon"></i>
        <div class="pulse-ring"></div>
        <div class="pulse-ring delay-1"></div>
      </div>
      <div class="scene-info">
        <h1 class="scene-title">{{ currentScene.name }}</h1>
        <p class="scene-desc">{{ currentScene.description }}</p>
        <button class="play-scene-btn" @click="$emit('toggle-play')">
           <i :class="isPlaying ? 'fa-solid fa-pause' : 'fa-solid fa-play'"></i>
           {{ isPlaying ? '暂停氛围音' : '播放氛围音' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  scenes: any[];
  currentScene: any;
  isPlaying: boolean;
}>();

defineEmits(['update:scene', 'toggle-play']);
</script>

<style scoped>
.scene-module {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 50px;
}

.scene-switcher {
  display: flex;
  justify-content: center;
  gap: 15px;
  flex-wrap: wrap;
}

.scene-item {
  padding: 8px 18px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s;
  font-size: 14px;
}

.scene-item.active {
  background: rgba(255, 255, 255, 0.15);
  color: white;
  border-color: rgba(255, 255, 255, 0.3);
}

.visual-center {
  text-align: center;
}

.visual-orb {
  width: 180px;
  height: 180px;
  background: rgba(255, 255, 255, 0.05);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 25px;
  position: relative;
}

.visual-orb i {
  font-size: 50px;
  color: white;
  z-index: 2;
}

.pulse-ring {
  position: absolute;
  inset: -8px;
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  opacity: 0;
}

.visual-orb.playing .pulse-ring {
  animation: pulse 3s infinite linear;
}

.pulse-ring.delay-1 {
  animation-delay: 1.5s;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 0.5; }
  100% { transform: scale(1.5); opacity: 0; }
}

.scene-title {
  font-size: 28px;
  margin-bottom: 10px;
}

.scene-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 25px;
  max-width: 350px;
}

.play-scene-btn {
  padding: 10px 25px;
  background: white;
  border: none;
  border-radius: 25px;
  color: black;
  font-weight: 600;
  cursor: pointer;
  transition: 0.3s;
}

.play-scene-btn:hover {
  transform: scale(1.05);
}
</style>
