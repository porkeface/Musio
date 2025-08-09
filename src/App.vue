<template>
  <link href="./css/all.min.css" rel="stylesheet">
  <!-- 画布元素，用于绘制樱花瓣 -->
  <Sakura />

  <header class="header">
    <nav id="nav">
      <div id="nav-name">
        <a href="">网页名称</a>
      </div>
      <div id="nav-cat">
        <ul>
          <li>
            <a href="">首页
            </a>
          </li>
          <li>
            <a href="">新人必听</a>
          </li>
          <li>
            <a href="">下载地址</a>
          </li>
        </ul>
      </div>

      <div id="nav-right">
        <div id="nav-right-inner">
          <div id="search">
            <div v-if="showSearch" id="search">
              <form method="get" action="">
                <input type="search" class="search-input" placeholder="搜索..." v-model="query" />
              </form>
            </div>
            <button type="submit" class="search-btn" @click="toggleSearch">
              <i class="fas fa-search"></i>
            </button>
          </div>
          <div id="dropdown">
            <button type="button">
              <i class="fal fa-sun"></i>
              <!-- <span class="visually-hidden bs-theme-text">主题颜色切换</span> -->
            </button>
            <ul>
              <li>
                <button type="button">
                  <i class="fal fa-sun"></i>
                  <span>Light</span>
                </button>
              </li>
              <li>
                <button type="button">
                  <i class="fal fa-moon"></i>
                  <span>Dark</span>
                </button>
              </li>
              <li>
                <button type="button">
                  <i class="fas fa-adjust"></i>
                  <span>Auto</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  </header>
  <main>  

    <div id="wrap" style="background-color:cadetblue;">
      <span class="wrap-body">
        <a class="item" style="background-color: aliceblue;">收藏</a>
        <a class="item" style="background-color: aliceblue;">歌单</a>
        <a class="item" style="background-color: aliceblue;">喜欢</a>
        <a class="item" style="background-color: aliceblue;">收藏</a>
        <a class="item" style="background-color: aliceblue;">全部歌曲</a>
        <a class="item" style="background-color: aliceblue;">听歌报告</a>
      </span>
    </div>
  </main>

</template>


<script lang="ts" setup>
import '@/css/all.min.css';
import '@/css/global.css';
// 确保路径正确，且文件名大小写匹配
import Sakura from './vue/Sakura.vue'; // 引入Sakura组件

import { createApp, ref, reactive, onMounted, onUnmounted } from 'vue';
const rea = ref(0)

const showSearch = ref(false)
const query = ref('')
const searchWrapper = ref(null)

const toggleSearch = () => {
  showSearch.value = true
}
</script>

<!-- <style>
/* @import '@/css/global.css' */
</style> -->

<style scoped>
*,
template {
  margin: 0;
  padding: 0;
  height: 100%;
  width: auto;
}

a {
  text-decoration: none;
  color: #333;
}

#nav {
  min-height: 3vh;
  display: flex;
  justify-content: space-around;
  padding: 10px 15%;
  background-color: brown;
  align-items: center;
  flex-wrap: wrap;
}

#nav div {
  /* display: inline-block; */
  /* padding: 0 10px; */

  border-radius: 10px;
  background-color: rgb(255, 255, 255);
  display: flex;
  justify-content: space-around;
  align-items: center;
}

#nav-name a {
  /* padding: 5px 10px; */
  font-size: var(--theme-size);
  font-family: var(--font-family);
  width: max-content;
  border-radius: 10px;
  background-color: rgb(255, 0, 0);

}

#nav-cat {
  padding: 0px 10px;

}

#nav-cat ul {
  display: flex;
  gap: 20px;
  justify-content: center;
  align-items: center;

}

#nav-cat ul li {
  border-radius: 20px;
  padding: 2px 10px;
  background-color: red;
  display: inline-block;
  width: max-content;
}

#nav-cat ul li:first-child {
  border: 1px solid black;
}

#nav-right {
  display: flex;
  height: 100%;
}

#nav-right-inner {
  height: 100%;
  display: flex;
  /* justify-content: center; */
  /* align-items: center; */
  padding: 0 5px;
}

#nav-right-inner div {
  padding: 0px 7px;
  /* background-color: rgb(180, 52, 52); */
}

#search {
  display: flex;
  align-items: center;
  border: 1px solid #333;
  border-radius: 20px !important;
}

form {
  display: contents;
  /*无布局容器 */
  /* border: 1px solid black; */
}

.search-input {
  border: none;
  padding: 7px 5px;
  outline: none;
  border-radius: 15px;

}



.search-btn {
  background: none;
  /* outline: none; */
  border: none;
  /* opacity: 0; */
}

#dropdown button {
  padding: 2px;
  border-radius: 50%;
  outline: none;
  border: none;
  background-color: wheat;
}

#dropdown ul {
  display: none;
}

/* #dropdown ul:hover{
  display: block;
} */

#dropdown ul li {
  list-style-type: none;
}


#wrap {
  display: flex;
  justify-content: center;
  font-size: 15px;
  border-radius: 10px;
  box-shadow: 10px;
  padding: 10px;
}

.wrap-body {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px;
  border-radius: 5px;
  background-color: aquamarine;
}

.item {
  flex-grow: 1;
  height: 100px;
  width: 300px;
  display: inline-block;
  border-radius: 10px;
  box-shadow: 10px;
  text-align: center;
  line-height: 100px;
}
</style>