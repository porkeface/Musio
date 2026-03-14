<template>
  <main class="song-list">
    <div class="song-item">歌曲列表组件开发中...</div>
    <div v-for="song in songs" :key="song.id" class="song-item" @click="handleItemClick($event, song)">
      <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
      <div class="controls">
        <button class="favorite-btn">
            <i class="fa-regular fa-arrow-down" @click="downloadSong(song.url)"></i>
        </button>
      </div>
    </div>
  </main>
</template>

<script lang="ts" setup name="Download">

import { computed, onMounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const songsStore = useSongsStore();
const songs = computed(() => songsStore.songs);

onMounted(() => {
  songsStore.fetchSongs();
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

// 处理 song-item 点击事件
const handleItemClick = (event: MouseEvent, song: Song) => {
  const songControls = (event.target as HTMLElement).closest('.controls');
  // 如果点击目标不在 controls 内，则播放音乐
  if (!songControls) {
    playSong(song);
  }
};
const downloadSong = (url: string) => {
  const fullUrl = `http://localhost:3000${url}`;
  const link = document.createElement('a');
  link.href = fullUrl;
  //按/分割为一个数组，移除并返回数组的最后一个元素，即歌名
  link.download = url.split('/').pop() || 'downloaded_song.mp3'; // 提取文件名  
  link.click();
}

</script>

<style scoped>

.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 40%;
  margin: 0 auto;
  padding: 15px;
  height: calc(100vh - 200px);
  overflow-y: auto;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4);

  /* 定义滚动条颜色变量 */
  --scrollbar-track-color: #f1f1f1;
  --scrollbar-thumb-color: #888;
  --scrollbar-thumb-hover: #555;

  
}
.song-list::-webkit-scrollbar {
  width: 6px;
}

.song-list::-webkit-scrollbar-track {
  background: var(--scrollbar-track-color);
  border-radius: 4px;
}

.song-list::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb-color);
  border-radius: 4px;
}

.song-list::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover);
}

/* 暗色主题样式 */
.dark-scroll {
  --scrollbar-track-color: #333;
  --scrollbar-thumb-color: #bbb;
  --scrollbar-thumb-hover: #ddd;
}

.song-item{
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgba(255, 255, 255,0.5);
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;

}

.song-item:hover {
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7); /* 鼠标悬停时的阴影效果 */
    background-color: rgba(115, 169, 207, 0.6); /* 鼠标悬停时的背景颜色 */
} 
.song-title {
  white-space: nowrap; /* 防止文本换行 */
  overflow: hidden; /* 隐藏溢出 */
  text-overflow: ellipsis; /* 溢出显示省略号（静态时） */
  width: auto; 
}

.controls{
  display: flex; /* 使用 flex 布局 */
  flex-wrap: nowrap; /* 防止换行 */
}

.controls button {
  background: none;
  border: none;
  color:  rgba(255, 255, 255,0.5);
  font-size: 1.2em;
  cursor: pointer;
  padding: 0 5px;
}

/* 手机端样式（屏幕宽度小于 px） */
@media (orientation: portrait) {

  .song-list {
    width: 80%; /* 手机端增加宽度 */
    height: 60vh; /* 这里用视高vh比较有效 */
    padding: 10px; /* 减少内边距 */
  }

}
</style>