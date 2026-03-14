<template>
  <div id="wrap">
    <div class="wrap-body">
      <div class="item-group">
        <RouterLink to="/home/collection" class="item">收藏</RouterLink>
        <RouterLink to="/home/lovesong" class="item">喜欢</RouterLink>
      </div>
      <div class="item-group">
        <RouterLink to="/home/album" class="item">合集</RouterLink>
        <RouterLink to="/home/songlist" class="item">歌单</RouterLink>
      </div>
      <RouterLink to="/home/allSong" class="item">全部歌曲</RouterLink>
      <RouterLink to="/home/report" class="item">听歌报告</RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts" name="Home">
import { RouterLink } from 'vue-router';
</script>

<style scoped>
#wrap {
  display: flex;
  justify-content: center;
  font-size: 15px; 
  border-radius: 10px;
  box-shadow: 10px;
  /* padding: 10px; */
  width: 80%;
  margin: 0 auto;
}

.wrap-body {
  flex: auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4); /* 半透明背景 */
}

.item-group{
  width: 100% ;
  display: flex;
  flex-direction: row;
  gap: 5px;
  justify-content: center;
}

.item {
  width: 100% ;
  border-radius: 10px;
  box-shadow: 10px;
  text-align: center;
  line-height: 100px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.5); /* 添加阴影效果 */
  transition: box-shadow 0.3s ease; /* 平滑过渡效果 */
  background-color: rgba(255, 255, 255, 0.4) ; 
}
a{
  text-decoration: none; /* 去掉下划线 */
  color: black; /* 链接颜色 */
}
a:hover {
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7); /* 鼠标悬停时的阴影效果 */
    background-color: rgba(255, 255, 255, 0.6); /* 鼠标悬停时的背景颜色 */
} 
</style>