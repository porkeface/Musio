<template>
  <footer class="audio-controls">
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

watch(() => songsStore.currentSong, (newSong) => {
  if (newSong && audioPlayer.value) {
    setTimeout(() => {
      audioPlayer.value?.play().catch(error => {
        console.error('播放失败，可能需要用户交互:', error);
      });
    }, 0);
  }
});

watch(() => songsStore.isPlaying, (playing) => {
  if (!audioPlayer.value) return;
  if (playing) {
    audioPlayer.value.play().catch(() => {});
  } else {
    audioPlayer.value.pause();
  }
});

const onPlaybackEnded = () => {
  songsStore.isPlaying = false;
};
</script>

<style scoped>
.audio-controls {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  background-color: rgba(30, 30, 30, 0.85);
  backdrop-filter: blur(12px);
  border-radius: 16px;
  padding: 8px 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.audio-controls audio {
  display: block;
  height: 36px;
  border-radius: 10px;
}
</style>
