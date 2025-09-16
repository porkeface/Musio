<template>
  <main class="song-list">
    <!-- <div v-for="(song, index) in songs" :key="index" class="song-item">
      <span>{{ song.title }} - {{ song.artist }}</span>
      <div class="song-controls">
        <button @click="$emit('play', index)" class="play-btn">▶️</button>
        <button @click="$emit('toggle-favorite', index)" class="favorite-btn" :class="{ 'favorited': song.isFavorite }">
          ❤️
        </button>
      </div>
    </div> -->
    
    <div >歌曲列表组件开发中...</div>

  </main>
</template>

<script>
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'SongList',
  props: {
    songs: Array,
  },
});
</script>

<style scoped>
.song-list {
  width: 30%;
  margin: 0 auto;
  padding: 20px;
  height: calc(100vh - 200px);
  overflow-y: auto;
  background-color: #ff6b6b;
}

.song-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  margin-bottom: 10px;
}

.song-controls button {
  background: none;
  border: none;
  color: white;
  font-size: 1.2em;
  cursor: pointer;
  margin-left: 10px;
}

.play-btn:hover, .favorite-btn:hover {
  color: #ff6b6b;
}

.favorited {
  color: #ff6b6b;
}

sapn{
  background-color: aqua;
  margin: 0 auto;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>