<template>
  <Glimmer />

  <template v-if="!hideChrome">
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
          </ul>
        </div>

        <div id="nav-right">
          <div id="nav-right-inner">

            <div id="search">
              <form method="get" @submit.prevent="submitSearch" :class="{ 'active-form': showSearch }">
                <input v-show="showSearch" type="search" class="search-input" placeholder="搜索..." v-model="query"
                  ref="searchInput" @blur="handleBlur" />
                <button type="submit" class="search-btn" aria-label="搜索" @click="toggleSearch">
                  <i class="fas fa-search"></i>
                </button>
              </form>
            </div>

            <div id="dropdown" @click="toggleMenu" @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave">
              <button id="mode-control" type="button" aria-label="切换主题">
                <i class="fal fa-sun down"></i>
              </button>
              <ul v-show="showDrop">
                <li>
                  <button type="button" aria-label="浅色主题" @click="setTheme('light'); showDrop = false">
                    <i class="fal fa-sun down"></i>
                    <span>Light</span>
                  </button>
                </li>
                <li>
                  <button type="button" aria-label="深色主题" @click="setTheme('dark'); showDrop = false">
                    <i class="fal fa-moon down"></i>
                    <span>Dark</span>
                  </button>
                </li>
                <li>
                  <button type="button" aria-label="自动主题" @click="setTheme('auto'); showDrop = false">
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

    <!-- 移动端底部导航栏 -->
    <nav class="mobile-tab-bar" v-if="!hideChrome">
      <RouterLink to="/" class="tab-item" :class="{ active: route.path === '/' }">
        <i class="fa-solid fa-house"></i>
        <span>首页</span>
      </RouterLink>
      <RouterLink to="/search" class="tab-item" :class="{ active: route.path.startsWith('/search') }">
        <i class="fa-solid fa-magnifying-glass"></i>
        <span>搜索</span>
      </RouterLink>
      <RouterLink to="/playlists" class="tab-item" :class="{ active: route.path.startsWith('/playlists') }">
        <i class="fa-solid fa-record-vinyl"></i>
        <span>歌曲库</span>
      </RouterLink>
      <RouterLink to="/liked" class="tab-item" :class="{ active: route.path.startsWith('/liked') || route.path.startsWith('/profile') }">
        <i class="fa-solid fa-user"></i>
        <span>我的</span>
      </RouterLink>
    </nav>

    <AudioControlsComponent />
    <KeyboardHelp />
    <PlayQueue />
    <AiChatDrawer />
    <ToastContainer />
  </template>

  <template v-else>
    <RouterView />
  </template>
</template>

<script lang="ts" setup>
// 确保路径正确，且文件名大小写匹配
import Glimmer from '@/components/Glimmer.vue';
import AudioControlsComponent from '@/components/AudioControlsComponent.vue';
import KeyboardHelp from '@/components/KeyboardHelp.vue';
import PlayQueue from '@/components/PlayQueue.vue';
import AiChatDrawer from '@/components/ai/AiChatDrawer.vue';
import ToastContainer from '@/components/ToastContainer.vue';

import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { RouterView, RouterLink, useRouter, useRoute } from 'vue-router';
import { useKeyboardShortcuts } from '@/composables/useKeyboardShortcuts';
import { useTheme } from '@/composables/useTheme';
import { useToast } from '@/composables/useToast';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const router = useRouter();
const route = useRoute();
const { setTheme } = useTheme();
const { error: toastError } = useToast();
const songsStore = useSongsStore();

const hideChrome = computed(() => route.path.startsWith('/admin'));

// 处理 /play?song=xxx 跳转后的自动播放
let songLoadSeq = 0;
watch(() => route.query.song, async (fp) => {
  if (!fp || typeof fp !== 'string') return;

  const seq = ++songLoadSeq;

  // 确保歌曲列表已加载
  if (songsStore.songs.length === 0) {
    await songsStore.fetchSongs();
  }
  if (seq !== songLoadSeq) return;

  let song: Song | undefined = songsStore.songs.find(s => s.fingerprint === fp);

  // 本地列表没有，从 API 获取
  if (!song) {
    try {
      const res = await fetch(`/api/music/by-fingerprint/${encodeURIComponent(fp)}`);
      if (res.ok) {
        const json = await res.json();
        song = json.data as Song;
        songsStore.songs.unshift(song);
      }
    } catch { /* 静默失败 */ }
  }
  if (seq !== songLoadSeq) return;

  if (song) {
    await songsStore.setCurrentSong(song);
  } else {
    toastError('找不到这首歌曲');
  }
}, { immediate: true });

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
    return;
  }
  router.push({ path: '/search', query: { q: query.value.trim() } });
  showSearch.value = false;
  query.value = '';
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


// 滚动事件处理（节流）
let scrollTicking = false;
const handleScroll = () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    const header = document.querySelector('.header');
    if (window.scrollY > 0) {
      header?.classList.add('sticky');
    } else {
      header?.classList.remove('sticky');
    }
    scrollTicking = false;
  });
};

useKeyboardShortcuts();

const openQueueHandler = () => { songsStore.queuePanelVisible = true; };

onMounted(() => {
  document.addEventListener('click', handleGlobalClick);
  window.addEventListener('scroll', handleScroll);
  window.addEventListener('musio:open-queue', openQueueHandler);
});

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick);
  window.removeEventListener('scroll', handleScroll);
  window.removeEventListener('musio:open-queue', openQueueHandler);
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

// 检查元素是否在 header 内部（包括 dropdown）
const headerContains = (element: HTMLElement) => {
  const header = document.querySelector('#dropdown')?.parentElement;
  return header?.contains(element) || false;
};

const toggleMenu = () => {
  showDrop.value = !showDrop.value;
};
</script>

<style>
@import '@/css/all.min.css';
@import '@/css/global.css';
</style>

<style scoped>
@import '@/css/app.css';


/* 移动端底部导航栏 */
.mobile-tab-bar {
  display: none;
}

@media (max-width: 768px) {
  /* 隐藏桌面顶部导航 */
  :deep(header.header) {
    display: none;
  }

  /* 主内容区给底部 tab 和播放器留出空间 */
  :deep(main) {
    padding-bottom: 140px;
  }

  /* 底部 Tab Bar */
  .mobile-tab-bar {
    display: flex;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 60px;
    background: rgba(18, 18, 18, 0.92);
    backdrop-filter: blur(20px) saturate(180%);
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    z-index: 5000;
    justify-content: space-around;
    align-items: center;
    padding: 0 8px;
    padding-bottom: env(safe-area-inset-bottom, 0);
  }

  .tab-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    flex: 1;
    height: 100%;
    text-decoration: none;
    color: rgba(255, 255, 255, 0.45);
    font-size: 10px;
    transition: color 0.2s;
    -webkit-tap-highlight-color: transparent;
  }

  .tab-item i {
    font-size: 20px;
    color: inherit;
    transition: transform 0.2s;
  }

  .tab-item span {
    font-weight: 500;
    letter-spacing: 0.3px;
  }

  .tab-item.active {
    color: #ff6b6b;
  }

  .tab-item.active i {
    transform: scale(1.1);
  }

  .tab-item:active {
    opacity: 0.7;
  }
}
</style>