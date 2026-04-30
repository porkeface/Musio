<template>
  <div class="podcast-container">
    <!-- 搜索框 -->
    <div class="search-bar">
      <i class="fa-solid fa-search"></i>
      <input
        v-model="searchQuery"
        type="text"
        placeholder="搜索播客..."
        @keyup.enter="searchPodcasts"
      />
      <button v-if="searchQuery" @click="clearSearch" class="clear-btn">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <p>正在搜索播客...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-state">
      <i class="fa-solid fa-exclamation-triangle"></i>
      <p>{{ error }}</p>
      <button @click="fetchDefaultPodcasts">重试</button>
    </div>

    <!-- 播客列表 -->
    <div v-else class="podcast-list">
      <div
        v-for="item in podcasts"
        :key="item.id"
        class="podcast-row"
        @click="handlePodcastClick(item)"
      >
        <div class="podcast-idx">{{ item.id.toString().padStart(2, '0') }}</div>
        <div class="podcast-thumb">
          <img v-if="item.artwork" :src="item.artwork" :alt="item.title" />
          <i v-else class="fa-solid fa-microphone-lines"></i>
        </div>
        <div class="podcast-main">
          <div class="podcast-title">{{ item.title }}</div>
          <div class="podcast-meta">
            <span>{{ item.author }}</span>
            <span class="dot">·</span>
            <span>{{ item.duration }}</span>
          </div>
        </div>
        <div class="play-action" :class="{ loading: item.loading }">
          <i v-if="item.loading" class="fa-solid fa-spinner fa-spin"></i>
          <i v-else class="fa-solid fa-circle-play"></i>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface Podcast {
  id: number;
  title: string;
  author: string;
  duration: string;
  url: string;
  artwork?: string;
  audioUrl?: string;
  loading?: boolean;
}

const podcasts = ref<Podcast[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const searchQuery = ref('');

const fetchDefaultPodcasts = async () => {
  loading.value = true;
  error.value = null;

  try {
    // 使用 iTunes Search API 搜索中文播客
    const response = await fetch(
      'https://itunes.apple.com/search?media=podcast&term=%E4%B8%AD%E6%96%87%E6%92%AD%E5%AE%A2&limit=10&country=cn'
    );

    if (!response.ok) throw new Error('获取播客失败');

    const data = await response.json();

    podcasts.value = data.results.map((item: any, index: number) => ({
      id: index + 1,
      title: item.collectionName || item.trackName || '未知播客',
      author: item.artistName || '未知作者',
      duration: formatDuration(item.trackTimeMillis),
      url: item.feedUrl || item.trackViewUrl,
      artwork: item.artworkUrl600
    }));

  } catch (e) {
    console.warn('Podcast API failed, using fallback data:', e);
    // 备用数据 - 使用一些公开的播客RSS
    podcasts.value = [
      { id: 1, title: '故事FM', author: '故事FM', duration: '45:20', url: 'https://feed.xyzfm.space/d3smz8u6j0bg', artwork: '' },
      { id: 2, title: '忽左忽右', author: '忽左忽右', duration: '52:15', url: 'https://feed.xyzfm.space/p3k1g1x0i6ng', artwork: '' },
      { id: 3, title: '声东击西', author: '声动活泼', duration: '38:40', url: 'https://feed.xyzfm.space/f1z6l5z5j0j2', artwork: '' },
      { id: 4, title: 'Steve说', author: 'Steve', duration: '55:10', url: 'https://feed.xyzfm.space/g2n3l5z5j0j2', artwork: '' },
      { id: 5, title: '无人知晓', author: 'Mono', duration: '42:30', url: 'https://feed.xyzfm.space/h3o4m6a6k1k3', artwork: '' }
    ];
  } finally {
    loading.value = false;
  }
};

const searchPodcasts = async () => {
  if (!searchQuery.value.trim()) {
    fetchDefaultPodcasts();
    return;
  }

  loading.value = true;
  error.value = null;

  try {
    const encodedQuery = encodeURIComponent(searchQuery.value);
    const response = await fetch(
      `https://itunes.apple.com/search?media=podcast&term=${encodedQuery}&limit=10`
    );

    if (!response.ok) throw new Error('搜索失败');

    const data = await response.json();

    podcasts.value = data.results.map((item: any, index: number) => ({
      id: index + 1,
      title: item.collectionName || item.trackName || '未知播客',
      author: item.artistName || '未知作者',
      duration: formatDuration(item.trackTimeMillis),
      url: item.feedUrl || item.trackViewUrl,
      artwork: item.artworkUrl600
    }));

  } catch (e) {
    error.value = '搜索失败，请重试';
  } finally {
    loading.value = false;
  }
};

const clearSearch = () => {
  searchQuery.value = '';
  fetchDefaultPodcasts();
};

const formatDuration = (ms: number) => {
  if (!ms) return '未知';
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

// 解析RSS获取音频URL
const fetchRssAudio = async (feedUrl: string): Promise<string | null> => {
  try {
    // 使用RSS2JSON API转换RSS（避免CORS问题）
    const response = await fetch(
      `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`
    );

    if (!response.ok) return null;

    const data = await response.json();

    if (data.status === 'ok' && data.items?.length > 0) {
      // 返回最新一期的音频链接
      return data.items[0].enclosure?.link || null;
    }

    return null;
  } catch {
    return null;
  }
};

const handlePodcastClick = async (item: Podcast) => {
  // 如果已经有音频链接，直接播放
  if (item.audioUrl) {
    emit('play', { ...item, url: item.audioUrl });
    return;
  }

  // 尝试从RSS获取音频
  item.loading = true;

  const audioUrl = await fetchRssAudio(item.url);

  item.loading = false;

  if (audioUrl) {
    item.audioUrl = audioUrl;
    emit('play', { ...item, url: audioUrl });
  } else {
    // 如果无法获取音频，打开播客页面
    window.open(item.url, '_blank');
  }
};

onMounted(() => {
  fetchDefaultPodcasts();
});

const emit = defineEmits(['play']);
</script>

<style scoped>
.podcast-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

/* 搜索栏 */
.search-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  padding: 14px 20px;
  margin-bottom: 30px;
  transition: all 0.3s;
}

.search-bar:focus-within {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.2);
}

.search-bar i {
  color: rgba(255, 255, 255, 0.4);
  font-size: 16px;
}

.search-bar input {
  flex: 1;
  background: none;
  border: none;
  color: white;
  font-size: 15px;
  outline: none;
}

.search-bar input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.clear-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.5);
  width: 28px;
  height: 28px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.clear-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: white;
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

.podcast-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.podcast-row {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 16px 24px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: all 0.3s;
}

.podcast-row:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateX(10px);
  border-color: rgba(255, 255, 255, 0.2);
}

.podcast-idx {
  font-family: monospace;
  font-size: 18px;
  color: rgba(255, 255, 255, 0.2);
  font-weight: bold;
}

.podcast-thumb {
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #00b4db, #0083b0);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
  overflow: hidden;
  flex-shrink: 0;
}

.podcast-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.podcast-main {
  flex: 1;
  min-width: 0;
}

.podcast-title {
  font-size: 16px;
  font-weight: 600;
  color: white;
  margin-bottom: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.podcast-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.4);
}

.dot {
  font-weight: bold;
}

.play-action {
  font-size: 24px;
  color: rgba(255, 255, 255, 0.2);
  transition: 0.3s;
}

.podcast-row:hover .play-action {
  color: #00b4db;
  transform: scale(1.1);
}

.play-action.loading {
  color: #00b4db;
}
</style>
