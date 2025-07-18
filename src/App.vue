<template>
  <header class="header">
    <nav id="nav">
      <div id="nav-name">
        <a href="">网页名称</a>
      </div>

      <div id="nav-cat">
        <ul>
          <li>
            <a href="">首页</a>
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
        <div id="nav-right-right">
          <div>
            <form method="get" action="">
              <input type="search" class="search-input" placeholder="搜索..." value="">
              <button type="submit" class="search-btn">
                <i>按钮</i>
              </button>
            </form>
          </div>
          <div id="dropdown">
            <button type="button">
              <i class="fa fa-sun-o"></i>
              <span class="visually-hidden bs-theme-text">主题颜色切换</span>
            </button>
            <ul>
              <li>
                <button type="button">
                  <i></i>
                  <span>Light</span>
                </button>
              </li>
              <li>
                <button type="button">
                  <i></i>
                  <span>Dark</span>
                </button>
              </li>
              <li>
                <button type="button">
                  <i></i>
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
import { createApp, ref, reactive } from 'vue';
const rea = ref(0)
</script>

<style scoped>
*,template {
  margin: 0;
  padding: 0;
  /* height: 100%;
  
  */
  width: auto;
}

#nav {
  display: flex;
  justify-content: space-around;

}

#nav div {
  /* display: inline-block;
  padding: 10px; */
  border-radius: 10px;
  background-color: blueviolet;
  display: flex;
  justify-content: center;
  align-items: center;
}
#nav-name a{
  /* padding: 10px; */
  border-radius: 10px;
  background-color: red;

}
/* #nav-cat{
  display: flex;
  gap: 10px;
} */
#nav-cat ul {
  display: flex;

  gap: 20px;
}

#nav-cat ul li {
  /* text-decoration: none; */
  border-radius: 10px;
  padding: 10px;
  background-color: red;
  display: inline-block;
}

#nav-right-right div {
  display: inline-block;
}

#dropdown ul{
  display: none;
}

#dropdown ul li{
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