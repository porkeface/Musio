// 引入defineStore用于创建store
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Song } from '@/types/song'

/**
 * 歌曲管理仓库 (Songs Store)
 * 职责：专门管理歌曲数据、当前播放状态等
 */
export const useSongsStore = defineStore('songs', () => {
  // --- State ---
  const songs = ref<Song[]>([]) // 歌曲列表
  const currentSong = ref<Song | null>(null) // 当前播放歌曲
  const isPlaying = ref(false) // 是否正在播放

  // --- Getters ---
  const currentSongUrl = computed(() => {
    return currentSong.value ? `http://localhost:3000${currentSong.value.url}` : ''
  })

  // --- Actions ---
  /**
   * 设置当前播放的歌曲
   * @param song 完整的歌曲对象
   */
  function setCurrentSong(song: Song) {
    currentSong.value = song
    isPlaying.value = true
  }

  /**
   * 切换播放/暂停状态
   */
  function togglePlay() {
    isPlaying.value = !isPlaying.value
  }

  /**
   * 从后端获取歌曲列表
   */
  async function fetchSongs() {
    try {
      const response = await fetch('http://localhost:3000/api/music/list')
      if (!response.ok) throw new Error('获取音乐列表失败')
      const data = await response.json()
      songs.value = data
    } catch (error) {
      console.error('fetchSongs error:', error)
    }
  }

  // 最后必须把要暴露的属性和方法 return 出来
  return {
    songs,
    currentSong,
    isPlaying,
    currentSongUrl,
    setCurrentSong,
    togglePlay,
    fetchSongs
  }
})
