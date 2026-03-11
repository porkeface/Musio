// 引入defineStore用于创建store
import {defineStore} from 'pinia'

// 定义并暴露一个store

export const useSongsStore = defineStore('songs', {
  state: () => ({
    songs: [
      { id: 1, title: '红色高跟鞋爆改版', artist: '宝藏girl栀海', url: '/src/song/宝藏girl栀海-红色高跟鞋爆改版.mp3' },
      { id: 2, title: '其实', artist: '陈壹千', url: '/src/song/陈壹千-其实.mp3' },
      { id: 3, title: '唯一', artist: '邓紫棋', url: '/src/song/G_E_M_ 邓紫棋 - 唯一.mp3' },
      { id: 4, title: '一万次悲伤', artist: '体育老师袁帅', url: '/src/song/体育老师袁帅-一万次悲伤.mp3' },
      { id: 5, title: 'Viva La Vida', artist: 'David Garrett', url: '/src/song/David Garrett - Viva La Vida.mp3' },
      { id: 6, title: '第57次取消发送 (加速版)', artist: '菲菲公主（陆绮菲）', url: '/src/song/菲菲公主（陆绮菲） - 第57次取消发送 (加速版).mp3' },
      { id: 7, title: '夜曲', artist: '周杰伦', url: '/src/song/周杰伦 - 夜曲.mp3' },
      { id: 8, title: '带我去找夜生活', artist: '告吾人', url: '/src/song/告五人 - 带我去找夜生活.mp3' },
      { id: 9, title: '又到天黑', artist: '告吾人', url: '/src/song/告五人 - 又到天黑.mp3' },
      { id: 4, title: '一万次悲伤', artist: '体育老师袁帅', url: '/src/song/体育老师袁帅-一万次悲伤.mp3' },
      { id: 5, title: 'Viva La Vida', artist: 'David Garrett', url: '/src/song/David Garrett - Viva La Vida.mp3' },
      { id: 6, title: '第57次取消发送 (加速版)', artist: '菲菲公主（陆绮菲）', url: '/src/song/菲菲公主（陆绮菲） - 第57次取消发送 (加速版).mp3' },
      { id: 7, title: '夜曲', artist: '周杰伦', url: '/src/song/周杰伦 - 夜曲.mp3' },
      { id: 8, title: '带我去找夜生活', artist: '告吾人', url: '/src/song/告五人 - 带我去找夜生活.mp3' },
      { id: 9, title: '又到天黑', artist: '告吾人', url: '/src/song/告五人 - 又到天黑.mp3' },
            { id: 4, title: '一万次悲伤', artist: '体育老师袁帅', url: '/src/song/体育老师袁帅-一万次悲伤.mp3' },
      { id: 5, title: 'Viva La Vida', artist: 'David Garrett', url: '/src/song/David Garrett - Viva La Vida.mp3' },
      { id: 6, title: '第57次取消发送 (加速版)', artist: '菲菲公主（陆绮菲）', url: '/src/song/菲菲公主（陆绮菲） - 第57次取消发送 (加速版).mp3' },
      { id: 7, title: '夜曲', artist: '周杰伦', url: '/src/song/周杰伦 - 夜曲.mp3' },
      { id: 8, title: '带我去找夜生活', artist: '告吾人', url: '/src/song/告五人 - 带我去找夜生活.mp3' },
      { id: 9, title: '又到天黑', artist: '告吾人', url: '/src/song/告五人 - 又到天黑.mp3' },      { id: 4, title: '一万次悲伤', artist: '体育老师袁帅', url: '/src/song/体育老师袁帅-一万次悲伤.mp3' },
      { id: 5, title: 'Viva La Vida', artist: 'David Garrett', url: '/src/song/David Garrett - Viva La Vida.mp3' },
      { id: 6, title: '第57次取消发送 (加速版)', artist: '菲菲公主（陆绮菲）', url: '/src/song/菲菲公主（陆绮菲） - 第57次取消发送 (加速版).mp3' },
      { id: 7, title: '夜曲', artist: '周杰伦', url: '/src/song/周杰伦 - 夜曲.mp3' },
      { id: 8, title: '带我去找夜生活', artist: '告吾人', url: '/src/song/告五人 - 带我去找夜生活.mp3' },
      { id: 9, title: '又到天黑', artist: '告吾人', url: '/src/song/告五人 - 又到天黑.mp3' },

    ] as Array<any>,
    currentSongUrl: '/src/song/红色高跟鞋纯享版.mp3', // 默认播放的歌曲 URL
  }),
  actions: {
    setCurrentSongUrl(url: string) {
      this.currentSongUrl = url;
    },
    async fetchSongs() {
      try {
        const response = await fetch('http://localhost:3000/api/music/list');
        if (!response.ok) throw new Error('获取音乐列表失败');
        const data = await response.json();
        // 处理 URL，添加后端基础路径
        this.songs = data.map((song: any) => ({
          ...song,
          url: `http://localhost:3000${song.url}`
        }));
      } catch (error) {
        console.error('fetchSongs error:', error);
      }
    }
  },
});