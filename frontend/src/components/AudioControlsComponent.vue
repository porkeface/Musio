<template>
  <footer class="audio-controls">
    <audio ref="audioPlayer" :src="currentSongUrl" controls @ended="onPlaybackEnded"></audio>
  </footer>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useSongsStore } from '@/store/songs';
import emitter from '@/utils/emitter';

const audioPlayer = ref<HTMLAudioElement | null>(null);
const store = useSongsStore();
const props = defineProps<{
  currentSongUrl: string;
}>();

// 播放当前歌曲
const playCurrentSong = () => {
  if (audioPlayer.value && store.currentSongUrl) {
    audioPlayer.value.src = store.currentSongUrl;
    audioPlayer.value.play().catch(error => console.error('播放失败:', error));
  }
};

// 播放结束处理
const onPlaybackEnded = () => {
  console.log('播放结束');
};

// 组件挂载时监听事件
onMounted(() => {
  emitter.on('playSong', (event: unknown) => {
    const url = event as string;
    store.setCurrentSongUrl(url); // 更新 Pinia 状态
    playCurrentSong(); // 播放新歌曲
  });
});


// 组件卸载时清理事件监听
onUnmounted(() => {
  emitter.off('playSong');
});
</script>

<style scoped>
.audio-controls {
  display: flex;
  justify-content: center;
}

</style>