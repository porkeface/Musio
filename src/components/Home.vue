<template>
        <div id="wrap">
      <div class="wrap-body">
        <div class="item-group">
          <RouterLink to="/home/collection" class="item">收藏</RouterLink>
          <a class="item">喜欢</a>
        </div>
        <div class="item-group">
          <a class="item" >合集</a>
          <a class="item">歌单</a>
        </div>
        <a class="item">全部歌曲</a>
        <a class="item">听歌报告</a>
      </div>
    </div>
</template>

<script  setup lang="ts"name="Home">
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
  width: 100%;
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;/* 允许换行 */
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
</style>