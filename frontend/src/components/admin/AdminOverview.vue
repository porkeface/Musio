<template>
  <div class="admin-overview">
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-music"></i></div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalSongs }}</span>
          <span class="stat-label">歌曲总数</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-list"></i></div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalPlaylists }}</span>
          <span class="stat-label">歌单数量</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-headphones"></i></div>
        <div class="stat-info">
          <span class="stat-value">{{ stats.totalPlays }}</span>
          <span class="stat-label">累计播放</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon"><i class="fa-solid fa-hard-drive"></i></div>
        <div class="stat-info">
          <span class="stat-value">{{ formatSize(stats.totalSize) }}</span>
          <span class="stat-label">存储占用</span>
        </div>
      </div>
    </div>

    <div class="quick-actions">
      <h3 class="actions-title">快捷操作</h3>
      <div class="actions-grid">
        <button class="action-card" @click="$emit('switch-tab', 'songs')">
          <i class="fa-solid fa-list-ul"></i>
          <span>歌曲管理</span>
        </button>
        <button class="action-card" @click="$emit('switch-tab', 'upload')">
          <i class="fa-solid fa-cloud-arrow-up"></i>
          <span>上传歌曲</span>
        </button>
        <button class="action-card" @click="$emit('switch-tab', 'database')">
          <i class="fa-solid fa-database"></i>
          <span>数据库</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { getUserId } from '@/utils/userId';

defineEmits<{ 'switch-tab': [tab: string] }>();

const stats = ref({
  totalSongs: 0,
  totalPlaylists: 0,
  totalPlays: 0,
  totalSize: 0,
});

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

onMounted(async () => {
  try {
    const userId = getUserId();
    const [songsRes, statsRes, playlistsRes] = await Promise.all([
      fetch('/api/music/list'),
      fetch(`/api/music/stats?user_id=${encodeURIComponent(userId)}`),
      fetch('/api/songlists/list'),
    ]);

    if (songsRes.ok) {
      const result = await songsRes.json();
      // 兼容新分页格式和旧数组格式
      const songs = Array.isArray(result) ? result : result.data;
      stats.value.totalSongs = Array.isArray(result) ? result.length : result.total;
      stats.value.totalSize = songs.reduce((sum: number, s: any) => sum + (s.size || 0), 0);
    }
    if (statsRes.ok) {
      const data = await statsRes.json();
      stats.value.totalPlays = data.total_plays || 0;
    }
    if (playlistsRes.ok) {
      const playlists = await playlistsRes.json();
      stats.value.totalPlaylists = playlists.length;
    }
  } catch (e) {
    console.error('获取概览数据失败:', e);
  }
});
</script>

<style scoped>
.admin-overview {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s;
}

.stat-card:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #ff9b9b 0%, #ff6b6b 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon i {
  font-size: 20px;
  color: white;
}

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: white;
}

.stat-label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.actions-title {
  font-size: 16px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}

.action-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  transition: all 0.3s;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.action-card i {
  font-size: 24px;
  color: #a0c4ff;
}

.action-card:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  transform: translateY(-2px);
}
</style>
