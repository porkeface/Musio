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
    audioPlayer.value.play().catch(() => {});
  } else {
    audioPlayer.value.pause();
  }
});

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