<template>
  <BaseSongList />
</template>

<script lang="ts" setup name="Album">
import BaseSongList from '@/components/BaseSongList.vue';
</script>

<style scoped>
/* 样式已移动到BaseSongList组件中 */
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