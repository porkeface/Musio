<template>
  <div class="lofi-container">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <p>正在加载电台...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-state">
      <i class="fa-solid fa-exclamation-triangle"></i>
      <p>{{ error }}</p>
      <button @click="fetchLofiStreams">重试</button>
    </div>

    <!-- 电台列表 -->
    <div v-else class="lofi-grid">
      <div
        v-for="stream in lofiStreams"
        :key="stream.id"
        class="lofi-card"
        @click="$emit('play', stream)"
      >
        <div class="lofi-cover" :style="{ background: stream.color }">
          <i class="fa-solid fa-radio"></i>
          <div class="live-indicator">LIVE</div>
        </div>
        <div class="lofi-info">
          <h3>{{ stream.name }}</h3>
          <p>{{ stream.desc }}</p>
        </div>
        <div class="play-btn-float">
          <i class="fa-solid fa-play"></i>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface LofiStream {
  id: number;
  name: string;
  desc: string;
  color: string;
  url: string;
}

const lofiStreams = ref<LofiStream[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);

const colors = ['#ff7f50', '#6a5acd', '#8b4513', '#ff00ff', '#20b2aa', '#ff6b6b', '#4ecdc4', '#45b7d1'];

const fetchLofiStreams = async () => {
  loading.value = true;
  error.value = null;

  try {
    // Radio Browser API - 搜索 lofi/chill 电台
    const response = await fetch(
      'https://de1.api.radio-browser.info/json/stations/search?name=lofi&limit=12&order=votes&reverse=true'
    );

    if (!response.ok) throw new Error('获取电台失败');

    const data = await response.json();

    lofiStreams.value = data.slice(0, 8).map((station: any, index: number) => ({
      id: station.stationuuid || index,
      name: station.name || `Lofi Radio ${index + 1}`,
      desc: station.tags?.split(',').slice(0, 2).join(', ') || 'Lo-fi Beats',
      color: colors[index % colors.length],
      url: station.url_resolved || station.url
    }));

  } catch (e) {
    // 如果API失败，使用备用硬编码数据
    console.warn('Radio API failed, using fallback data:', e);
    lofiStreams.value = [
      { id: 1, name: 'Lofi Girl Radio', desc: 'Beats to relax/study to', color: '#ff7f50', url: 'https://play.streamafrica.net/lofiradio' },
      { id: 2, name: 'Chillhop Radio', desc: 'Smooth jazzy beats', color: '#6a5acd', url: 'https://cast.chillhop.com/chillhop.mp3' },
      { id: 3, name: 'Coffee Shop Vibes', desc: 'Acoustic & soft lofi', color: '#8b4513', url: 'https://stream.zeno.fm/ehg4a9fdruquv' },
      { id: 4, name: 'Study FM', desc: 'Focus & productivity', color: '#20b2aa', url: 'https://radio.studyfm.net/studyfm.mp3' },
      { id: 5, name: 'Jazz Vibes', desc: 'Lo-fi jazz fusion', color: '#ff6b6b', url: 'https://jazz-wr04.ice.infomaniak.ch/jazz-wr04-128.mp3' },
      { id: 6, name: 'Beat Kitchen', desc: 'Chill beats daily', color: '#4ecdc4', url: 'https://stream.zeno.fm/0r0xa792kwzuv' },
      { id: 7, name: 'Night Owl Radio', desc: 'Late night study session', color: '#45b7d1', url: 'https://stream.nighowlradio.com/nightowl.mp3' },
      { id: 8, name: 'Zen Beats', desc: 'Meditation & relaxation', color: '#9b59b6', url: 'https://stream.zeno.fm/f3wvbb66rk0uv' }
    ];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchLofiStreams();
});

defineEmits(['play']);
</script>

<style scoped>
.lofi-container {
  padding: 20px;
  animation: fadeIn 0.5s ease;
}

/* 加载状态 */
.loading-state, .error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 60px 20px;
  color: rgba(255, 255, 255, 0.5);
}

.loading-state i, .error-state i {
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

.lofi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 30px;
}

.lofi-card {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 24px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  position: relative;
  transition: all 0.3s ease;
}

.lofi-card:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-8px);
}

.lofi-cover {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 18px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.lofi-cover i {
  font-size: 40px;
  color: white;
}

.live-indicator {
  position: absolute;
  top: 12px;
  left: 12px;
  background: #ff4757;
  color: white;
  font-size: 10px;
  padding: 4px 8px;
  border-radius: 6px;
  font-weight: 800;
}

.lofi-info h3 {
  font-size: 18px;
  margin-bottom: 6px;
  color: white;
}

.lofi-info p {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.play-btn-float {
  position: absolute;
  right: 24px;
  bottom: 60px;
  width: 48px;
  height: 48px;
  background: #ff9b9b;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: translateY(10px);
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(255, 155, 155, 0.4);
}

.lofi-card:hover .play-btn-float {
  opacity: 1;
  transform: translateY(0);
}

.play-btn-float i {
  color: white;
  margin-left: 3px;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
