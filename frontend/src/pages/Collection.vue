<template>
  <main class="song-list">
    <div class="song-item">歌曲列表组件开发中...</div>
    <div v-for="(song, index) in songs" :key="index" class="song-item" @click="handleItemClick($event,song.url)">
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

<script lang="ts" setup name="Collection">

import { useSongsStore } from '@/store/songs';
import emitter from '@/utils/emitter';

const songsStore = useSongsStore();
const songs = songsStore.songs;



// 模拟歌曲 URL (根据实际情况调整路径)
const songUrls: Record<string, string> = {
  '红色高跟鞋纯享版': '/src/song/红色高跟鞋纯享版.mp3',
  '其实': '/src/song/其实.mp3', // 确保文件存在
};
interface song {
  title: string;
  artist: string;
  url: string; // 假设每首歌有一个唯一的 URL 字段
  // 其他字段根据实际情况添加
}
const playSong = (url:string) => {
  const songUrl = url || '/src/song/红色高跟鞋纯享版.mp3'; // 默认URL
  songsStore.setCurrentSongUrl(songUrl);
  emitter.emit('playSong', songUrl); // 通知播放器播放
};

// 处理 song-item 点击事件
const handleItemClick = (event: MouseEvent, url: string) => {
  const songControls = (event.target as HTMLElement).closest('.controls');
  // 如果点击目标不在 controls 内，则播放音乐
  if (!songControls) {
    playSong(url);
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