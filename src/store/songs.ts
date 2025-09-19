// 引入defineStore用于创建store
import {defineStore} from 'pinia'

// 定义并暴露一个store

export const useSongsStore = defineStore('songs', {
  state: () => ({
    songs: [
      { id: 1, title: '红色高跟鞋纯享版', artist: '花儿乐队', url: '/src/song/红色高跟鞋纯享版.mp3' },
      { id: 2, title: '其实', artist: '陈壹千', url: '/src/song/其实.mp3' },
    ] as Array<any>,
    currentSongUrl: '/src/song/红色高跟鞋纯享版.mp3', // 默认播放的歌曲 URL
  }),
  actions: {
    setCurrentSongUrl(url: string) {
      this.currentSongUrl = url;
    },
  },
});