<template>
  <footer class="audio-controls">
    <!-- 使用 store 中的 currentSongUrl 作为播放源 -->
    <audio 
      ref="audioPlayer" 
      :src="songsStore.currentSongUrl" 
      controls 
      @ended="onPlaybackEnded"
    ></audio>
  </footer>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useSongsStore } from '@/store/songs';

// 创建一个对 <audio> 标签的引用 (绰号)
// ⚠️ 重要：这里的变量名 "audioPlayer" 必须与模板中 <audio ref="audioPlayer"> 的名字完全一致
// 这样 Vue 才能自动把真实的 DOM 元素连接到这个变量上
// - audioPlayer是一个 Proxy 对象，audioPlayer.value 是真正的 <audio> 元素
const audioPlayer = ref<HTMLAudioElement | null>(null);
const songsStore = useSongsStore();

// 监听 store 中 currentSong 的变化，一旦变化就自动播放
watch(() => songsStore.currentSong, (newSong) => {
  if (newSong && audioPlayer.value) {
    // 这里的 src 会通过模板中的 :src 自动更新
    // 我们只需要在 nextTick 或 src 更新后调用 play()
    setTimeout(() => {
      audioPlayer.value?.play().catch(error => {
        console.error('播放失败，可能需要用户交互:', error);
      });
    }, 0);
  }
});

// 监听 store 中的播放/暂停状态
watch(() => songsStore.isPlaying, (playing) => {
  if (!audioPlayer.value) return;
  if (playing) {
    // 播放音乐。由于 play() 返回一个 Promise，浏览器可能会因为“自动播放限制”拒绝播放。
    // 使用 .catch(() => {}) 是为了捕获并忽略这个错误，防止控制台爆红。
    audioPlayer.value.play().catch(() => {});
  } else {
    audioPlayer.value.pause();
  }
});

// 音乐播放结束后处理函数
const onPlaybackEnded = () => {
  console.log('播放结束');
  songsStore.isPlaying = false;
  // 这里以后可以添加自动播放下一首的逻辑：songsStore.playNext()
};
</script>

<style scoped>
.audio-controls {
  display: flex;
  justify-content: center;
}

</style>