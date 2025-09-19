<template>
  <main class="song-list">
    <div class="song-item">歌曲列表组件开发中...</div>
    <div v-for="(song, index) in songs" :key="index" class="song-item" @click="playSong(song)">
      <span>{{ song.title }}-{{ song.artist }}</span>
      <div class="song-controls">
        <!-- <button  class="play-btn">▶️</button> -->
        <button class="favorite-btn">❤️</button>
      </div>
    </div>

  </main>
</template>

<script lang="ts" setup name="SongList">

import { useSongsStore } from '@/store/songs';
import emitter from '@/utils/emitter';

const songsStore = useSongsStore();
const songs = songsStore.songs;


// 模拟歌曲 URL (根据实际情况调整路径)
const songUrls: Record<string, string> = {
  '红色高跟鞋纯享版': '/src/song/红色高跟鞋纯享版.mp3',
  '其实': '/src/song/其实.mp3', // 确保文件存在
};
interface Song {
  title: string;
  artist: string;
  // 其他字段根据实际情况添加
}
const playSong = (song: Song) => {
  const songUrl = songUrls[song.title] || '/src/song/红色高跟鞋纯享版.mp3'; // 默认URL
  songsStore.setCurrentSongUrl(songUrl);
  emitter.emit('playSong', songUrl); // 通知播放器播放
};

</script>

<style scoped>
.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 40%;
  margin: 0 auto;
  padding: 20px;
  height: calc(100vh - 200px);
  overflow-y: auto;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4);
}

/* .song-item {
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
} */
.song-item{
  /* padding: 0 10px; */
  /* margin: 0 10px; */
  display: flex;
  justify-content: space-between;
  background-color: rgba(255, 255, 255,0.5);
  padding: 10px 0;
  /* text-align: center; */
  border-radius: 10px;
}
</style>