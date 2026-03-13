// 引入defineStore用于创建store
import {defineStore} from 'pinia'

// 定义并暴露一个store

interface Song {
  id: number;
  title: string;
  artist: string;
  album: string;
  url: string;
  fingerprint: string;
}

export const useSongsStore = defineStore('songs', {
  state: () => ({
    songs: [] as Song[], // 初始歌曲列表为空，从后端获取
    currentSong: null as Song | null, // 当前播放的完整歌曲对象
    isPlaying: false, // 是否正在播放
  }),
  getters: {
    // 获取当前播放歌曲的完整 URL
    currentSongUrl: (state) => {
      return state.currentSong ? `http://localhost:3000${state.currentSong.url}` : '';
    }
  },
  actions: {
    // 设置当前播放的歌曲
    setCurrentSong(song: Song) {
      this.currentSong = song;
      this.isPlaying = true;
    },
    // 切换播放/暂停状态
    togglePlay() {
      this.isPlaying = !this.isPlaying;
    },
    // 从后端获取歌曲列表
    async fetchSongs() {
      try {
        const response = await fetch('http://localhost:3000/api/music/list');
        if (!response.ok) throw new Error('获取音乐列表失败');
        const data = await response.json();
        this.songs = data;
      } catch (error) {
        console.error('fetchSongs error:', error);
      }
    }
  },
});