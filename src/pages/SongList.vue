<template>
  <div id="wrap">
    <div class="wrap-body">
      <div class="top-bar">
        <span>属于你の歌单</span>
        <div class="control">
          <i class="fa-regular fa-plus"></i>
          <i class="fa-solid fa-right-from-bracket"></i>
        </div>
      </div>
      <div class="item-group">
        <RouterLink to="/home/collection" class="item">收藏</RouterLink>
        <RouterLink to="/home/lovesong" class="item">喜欢</RouterLink>
      </div>
      <div class="item-group">
        <RouterLink to="/home/album" class="item">合集</RouterLink>
        <RouterLink to="/home/songlist" class="item">歌单</RouterLink>
      </div>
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
  padding: 10px;
  width: 80%;
  margin: 0 auto;
  box-sizing: border-box; /* 包括padding和border在内计算宽度 */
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
  background-color: rgba(127, 133, 127, 0.4); /* 半透明背景 */
}

.item-group{
  width: 100% ;
  display: flex;
  flex-direction: row;
  gap: 5px;
  justify-content: center;
}

.item {
  flex: 1; /* 自动分配宽度 */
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

.top-bar{
  display: flex;
  width: 100%;
  align-items: center;
  /* background-color: red; */
}
span{
  font-size: 20px;
  color: white;
  margin-left: 10px;
  /* background-color: blue; */

}
.control{
  display: flex;
  /* 靠右 */
  margin-left: auto; 
  gap: 15px;
  padding: 5px;
  margin-right:20px; ;
  font-size: 20px;
  color: white;
  cursor: pointer;
  /* background-color: blue; */
}
</style>