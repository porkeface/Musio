<template>
  <main class="song-list">
    <div class="song-item">歌曲列表组件开发中...</div>
    <div v-for="song in songs" :key="song.id" class="song-item" @click="handleItemClick($event, song)">
      <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
      <div class="controls">
        <!-- <button  class="play-btn">▶️</button> -->
        <button class="favorite-btn">
          <i class="fa-regular fa-heart"></i>
        </button>
        <button class="favorite-btn">
          <i class="fa-regular fa-plus"></i>
        </button>
      </div>
    </div>
  </main>
</template>

<script lang="ts" setup name="Album">

import { onMounted, computed } from 'vue';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const songsStore = useSongsStore();
const songs = computed(() => songsStore.songs);

onMounted(() => {
  songsStore.fetchSongs();
});

/**
 * 核心逻辑：处理歌曲播放
 * 将选中的歌曲对象存入 Pinia Store，触发全局播放器的响应
 */
const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

/**
 * 交互逻辑：处理歌曲列表项的点击事件
 * 
 * 为什么需要这个函数？
 * 因为歌曲行里包含“收藏”和“添加”按钮。如果用户点按钮，我们不希望触发切歌。
 * 
 * @param event - 鼠标点击事件对象
 * @param song - 当前点击的歌曲数据
 */
const handleItemClick = (event: MouseEvent, song: Song) => {
  // 💡 关键技巧：检查点击的位置
  // .closest('.controls') 会从点击的标签开始往上找，看它是不是在 class="controls" 的盒子内部
  const songControls = (event.target as HTMLElement).closest('.controls');
  
  // 如果点击的不是按钮区域（即 songControls 为空），才执行播放
  if (!songControls) {
    playSong(song);
  }
};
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

/* 定义从右往左的滚动动画 */
/* @keyframes scroll {
  0% {
    transform: translateX(100%); 
  }
  100% {
    transform: translateX(-100%);
  }
} */
.controls button {
  background: none;
  border: none;
  color:  rgba(255, 255, 255,0.5);
  font-size: 1.2em;
  cursor: pointer;
  padding: 0 5px;
}

/* 手机端样式（屏幕宽度小于 px） */
/*
  orientation: portrait：表示屏幕宽度 ≤ 高度（竖屏模式）。适用于手机竖持或平板竖屏。
  orientation: landscape：表示屏幕宽度 > 高度（横屏模式）。适用于手机横持或平板横屏。
  max-width: 400px：表示屏幕宽度小于等于 400 像素。适用于小屏幕设备。

*/
@media (orientation: portrait) {
  .song-list {
    width: 80%; /* 手机端增加宽度 */
    height: 60vh; /* 这里用视高vh比较有效 */
    padding: 10px; /* 减少内边距 */
  }


}


</style>