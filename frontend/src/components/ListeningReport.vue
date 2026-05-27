<template>
  <section class="listening-report">
    <h2 class="section-title">
      <i class="fa-solid fa-chart-line"></i>
      听歌报告
    </h2>
    <div v-if="loading" class="loading-state">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <span>加载中...</span>
    </div>
    <div v-else class="report-grid">
      <div class="report-card total-time">
        <div class="card-content">
          <span class="label">累计听歌</span>
          <div class="value-group">
            <span class="value">{{ formatNumber(stats.total_plays) }}</span>
            <span class="unit">次</span>
          </div>
        </div>
        <div class="card-icon"><i class="fa-solid fa-headphones"></i></div>
      </div>

      <div class="report-card top-genre">
        <div class="card-content">
          <span class="label">最爱歌手</span>
          <div class="value-group">
            <span class="value">{{ topArtist }}</span>
          </div>
        </div>
        <div class="card-icon"><i class="fa-solid fa-microphone"></i></div>
      </div>

      <div class="report-card activity">
        <span class="label">听歌习惯 (最近一周)</span>
        <div class="chart-container">
          <div v-for="(val, index) in normalizedWeekData" :key="index" class="bar-wrapper">
            <div class="bar" :style="{ height: val + '%' }"></div>
            <span class="day">{{ days[index] }}</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { getUserId } from '@/utils/userId';

interface ListeningStats {
  total_plays: number;
  week_data: number[];
  top_artists: { artist: string; play_count: number }[];
}

const stats = ref<ListeningStats>({
  total_plays: 0,
  week_data: [0, 0, 0, 0, 0, 0, 0],
  top_artists: []
});
const loading = ref(true);

const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

const topArtist = computed(() => {
  return stats.value.top_artists.length > 0 ? stats.value.top_artists[0].artist : '暂无数据';
});

// 将周数据归一化到 0-100 的百分比
const normalizedWeekData = computed(() => {
  const data = stats.value.week_data;
  const max = Math.max(...data, 1); // 避免除以 0
  return data.map(val => Math.round((val / max) * 100));
});

const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

const fetchStats = async () => {
  loading.value = true;
  try {
    const userId = getUserId();
    const response = await fetch(`/api/music/stats?user_id=${encodeURIComponent(userId)}`);
    if (!response.ok) throw new Error('获取统计失败');
    const data = await response.json();
    stats.value = data;
  } catch (error) {
    console.error('获取听歌统计失败:', error);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchStats();
});
</script>

<style scoped>
.listening-report {
  width: 100%;
  margin-bottom: 24px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px;
  color: rgba(255, 255, 255, 0.5);
}

.loading-state i {
  font-size: 24px;
  color: rgba(255, 255, 255, 0.3);
}

.section-title {
  font-size: 18px;
  color: white;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0 4px;
  text-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.section-title i {
  color: #a0c4ff;
}

.report-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.report-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
}

.card-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  z-index: 1;
}

.label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.value-group {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.value {
  font-size: 24px;
  font-weight: 700;
  color: #fff;
}

.unit {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
}

.card-icon {
  font-size: 32px;
  color: rgba(255, 255, 255, 0.05);
  position: absolute;
  right: 15px;
  bottom: 10px;
}

.report-card.activity {
  grid-column: span 2;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
}

.chart-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  width: 100%;
  height: 100px;
  padding-top: 10px;
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.bar {
  width: 12px;
  background: linear-gradient(to top, #ff9b9b, #ff6b6b);
  border-radius: 6px;
  transition: height 1s ease-out;
}

.day {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

@media (max-width: 600px) {
  .report-card.activity {
    grid-column: span 1;
  }
}
</style>
