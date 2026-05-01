<template>
  <!-- 画布元素，用于绘制樱花瓣 -->
  <!-- <Sakura /> -->
  <!-- 微光效果组件 -->
  <Glimmer />

  <header class="header">
    <nav id="nav">
      <div id="nav-name">
        <RouterLink to="/admin">陈彬彬の歌单</RouterLink>
      </div>
      <div id="nav-cat">
        <ul>
          <li>
            <RouterLink to="/">首页</RouterLink>
          </li>
          <!-- <li>
            <RouterLink to="/songs">歌曲</RouterLink>
          </li> -->
          <li>
            <RouterLink to="/playlists">歌单</RouterLink>
          </li>
          <li>
            <RouterLink to="/liked">喜欢</RouterLink>
          </li>
          <li>
             <RouterLink to="/fm">FM</RouterLink>
          </li>
          <li>
             <RouterLink to="/profile">关于我</RouterLink>
          </li>
<!-- 
          <li>
            <RouterLink to="/download">下载</RouterLink>
          </li> -->
        </ul>
      </div>

      <div id="nav-right">
        <div id="nav-right-inner">

          <div id="search">
            <form method="get" @submit.prevent="submitSearch" :class="{ 'active-form': showSearch }">
              <input v-show="showSearch" type="search" class="search-input" placeholder="搜索..." v-model="query"
                ref="searchInput" @blur="handleBlur" />
              <button type="submit" class="search-btn" @click="toggleSearch">
                <i class="fas fa-search"></i>
              </button>
            </form>
          </div>

          <div id="dropdown" @click="toggleMenu" @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave">
            <button id="mode-control" type="button">
              <i class="fal fa-sun down"></i>
              <!-- <span class="visually-hidden bs-theme-text">主题颜色切换</span> -->
            </button>
            <ul v-show="showDrop">
              <li>
                <button type="button">
                  <i class="fal fa-sun down"></i>
                  <span>Light</span>
                </button>
              </li>
              <li>
                <button type="button">
                  <i class="fal fa-moon down"></i>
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
      <RouterView />
  </main>
  
  <AudioControlsComponent />
</template>

<script lang="ts" setup>
// 确保路径正确，且文件名大小写匹配
import Sakura from '@/components/Sakura.vue'; // 引入Sakura组件
import Glimmer from '@/components/Glimmer.vue'; // 引入Glimmer组件
import AudioControlsComponent from '@/components/AudioControlsComponent.vue'; // 引入音频控制组件

import {ref, nextTick, reactive,watch, onMounted, onUnmounted } from 'vue';
import { RouterView,RouterLink } from 'vue-router';
import { useSongsStore } from './store/songs';

const SongsStore = useSongsStore();

const rea = ref(0)

const showSearch = ref(false)
const showDrop = ref(false)
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null); // 输入框引用

// 点击按钮逻辑
const toggleSearch = (e: Event) => {
  if (!showSearch.value) {
    // 第一次点击 → 显示输入框并聚焦
    e.preventDefault(); // 阻止表单立即提交
    showSearch.value = true;
    nextTick(() => {
      searchInput.value?.focus();
    });
  }
    // 第二次点击 → 允许表单提交
    // 什么也不用做，让 form 的 submit 触发

};

// 表单提交逻辑
const submitSearch = () => {
  if (!query.value.trim()) {
    alert("请输入搜索内容");
    return;
  }
  alert("搜索关键词:" + query.value);

  // 如果需要跳转，可以改成：
  // window.location.href = `/search?q=${encodeURIComponent(query.value)}`
};

// 输入框失去焦点逻辑
const handleBlur = (e: FocusEvent) => {
  const relatedTarget = e.relatedTarget as HTMLElement | null;
  if (relatedTarget?.classList.contains('search-btn')) {
    return;
  }
  showSearch.value = false;
};
// 全局点击事件：点击搜索区域外隐藏输入框
const handleGlobalClick = (e: MouseEvent) => {
  if (!showSearch.value) return;
  const target = e.target as HTMLElement;
  const searchContainer = document.getElementById('search');
  // 如果点击不在搜索区域内，隐藏输入框
  if (searchContainer && !searchContainer.contains(target)) {
    showSearch.value = false;
  }
};


// 滚动事件处理
const handleScroll = () => {
  const header = document.querySelector('.header');
  if (window.scrollY > 0) {
    header?.classList.add('sticky');
  } else {
    header?.classList.remove('sticky');
  }
};

onMounted(() => {
  document.addEventListener('click', handleGlobalClick);
  window.addEventListener('scroll', handleScroll);
});

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick);
  window.removeEventListener('scroll', handleScroll);
});


// 鼠标进入 header 时
const handleMouseEnter = () => {
  showDrop.value = true; // 悬浮时显示下拉菜单
};

// 鼠标离开 header 时，暂不立即隐藏
const handleMouseLeave = (e: MouseEvent) => {
  // 仅当鼠标离开 header 且不在 dropdown 区域时隐藏
  const relatedTarget = e.relatedTarget as HTMLElement | null;
  if (relatedTarget && !headerContains(relatedTarget)) {
    showDrop.value = false;
  }
};

// 鼠标进入 dropdown 时
const handleDropdownEnter = () => {
  showDrop.value = true; // 保持下拉菜单可见
};

// 鼠标离开 dropdown 时
const handleDropdownLeave = (e: MouseEvent) => {
  const relatedTarget = e.relatedTarget as HTMLElement | null;
  if (relatedTarget && !headerContains(relatedTarget)) {
    showDrop.value = false; // 仅当完全离开交互区域时隐藏
  }
};

// 检查元素是否在 header 内部（包括 dropdown）
const headerContains = (element: HTMLElement) => {
  const header = document.querySelector('#dropdown')?.parentElement;
  return header?.contains(element) || false;
};

const toggleMenu = () => {
  showDrop.value = !showDrop.value;
};


// const downloadSong=()=>{ 
//       // 可选：动态触发下载（如果需要额外逻辑，如检查登录）
//       const link = document.createElement('a');
//       link.href = '/src/song/红色高跟鞋纯享版.mp3'; 
//       link.download = '红色高跟鞋纯享版.mp3'; // 下载后的文件名
//       link.click();
//     };

// 监听 Pinia 的 currentSongUrl 变化
// watch(() => SongsStore.currentSongUrl, (newUrl) => {
//   SongsStore.currentSongUrl = newUrl;
// });



</script>

<style>
@import '@/css/all.min.css';
@import '@/css/global.css';
</style>

<style scoped>
@import '@/css/app.css';
</style>