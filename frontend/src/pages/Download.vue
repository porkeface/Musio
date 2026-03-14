<template>
  <BaseSongList :show-placeholder="true">
    <template #controls="{ song }">
      <button class="favorite-btn" @click="downloadSong(song.url)">
        <i class="fa-regular fa-arrow-down"></i>
      </button>
    </template>
  </BaseSongList>
</template>

<script lang="ts" setup name="Download">
import BaseSongList from '@/components/BaseSongList.vue';
import type { Song } from '@/types/song';

const downloadSong = (url: string) => {
  const fullUrl = `http://localhost:3000${url}`;
  const link = document.createElement('a');
  link.href = fullUrl;
  link.download = url.split('/').pop() || 'downloaded_song.mp3';
  link.click();
}
</script>

<style scoped>
/* 样式已移动到BaseSongList组件中 */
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