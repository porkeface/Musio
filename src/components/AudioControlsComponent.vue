<template>
  <footer class="audio-controls">
    <audio ref="audioPlayer" :src="currentSongUrl" controls></audio>
  </footer>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'AudioControlsComponent',
  props: {
    currentSongUrl: String,
  },
});
</script>

<style scoped>
.audio-controls {
  /* position: fixed; */
  /* bottom: 20px; */
  /* left: 50%;
  transform: translateX(-50%); */
  display: flex;
  justify-content: center;
  /* background-color: aqua; */
}


</style>