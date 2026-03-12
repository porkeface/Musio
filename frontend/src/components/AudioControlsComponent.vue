<template>
  <footer class="audio-controls">
    <audio ref="audioPlayer" :src="currentSongUrl" controls @ended="onPlaybackEnded"></audio>
  </footer>
</template>

<script setup lang="ts">
// 引入 Vue 3 的核心功能：ref (响应式引用), onMounted (挂载后钩子), onUnmounted (卸载前钩子)
import { ref, onMounted, onUnmounted } from 'vue';

// 引入 Pinia 的状态管理 store，用于获取和设置全局的歌曲状态
import { useSongsStore } from '@/store/songs';
import emitter from '@/utils/emitter';


const audioPlayer = ref<HTMLAudioElement | null>(null);
const store = useSongsStore();

// 定义组件的 props，接收来自父组件的初始歌曲 URL
const props = defineProps<{
  currentSongUrl: string;
}>();

// 定义一个方法来播放当前歌曲
const playCurrentSong = () => {
  // 确保 audio 元素已挂载且 Pinia 中有当前的歌曲 URL
  if (audioPlayer.value && store.currentSongUrl) {
    audioPlayer.value.src = store.currentSongUrl;
    audioPlayer.value.play().catch(error => console.error('播放失败:', error));
  }
};

// 定义歌曲播放自然结束时的回调函数
const onPlaybackEnded = () => {
  console.log('播放结束');
  // 在这里可以添加逻辑，例如自动播放下一首
};

// onMounted 生命周期钩子：当组件被挂载到 DOM 后执行
onMounted(() => {
  // 监听名为 'playSong' 的全局事件
  emitter.on('playSong', (event: unknown) => {
    const url = event as string;
    store.setCurrentSongUrl(url);
    playCurrentSong();
  });
});


// onUnmounted 生命周期钩子：当组件被卸载前执行
onUnmounted(() => {
  // 移除对 'playSong' 事件的监听，防止内存泄漏
  emitter.off('playSong');
});
</script>

<style scoped>
.audio-controls {
  display: flex;
  justify-content: center;
}

</style>