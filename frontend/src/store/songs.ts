// 引入defineStore用于创建store
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Song } from '@/types/song'
import { getUserId } from '@/utils/userId'
import { addRecentlyPlayed } from '@/utils/recentlyPlayed'

export type PlayMode = 'sequence' | 'loop' | 'random';

/**
 * 歌曲管理仓库 (Songs Store)
 * 职责：专门管理歌曲数据、当前播放状态等
 */
export const useSongsStore = defineStore('songs', () => {
  // --- State ---
  const songs = ref<Song[]>([]) // 歌曲列表
  const likedSongs = ref<Song[]>([]) // 喜欢的歌曲列表
  const currentSong = ref<Song | null>(null) // 当前播放歌曲
  const isPlaying = ref(false) // 是否正在播放
  const playMode = ref<PlayMode>('sequence') // 播放模式

  // --- Getters ---
  const currentSongUrl = computed(() => {
    return currentSong.value ? currentSong.value.url : ''
  })

  // --- Actions ---

  function getCurrentUserId(): string {
    try {
      return getUserId()
    } catch {
      return 'default'
    }
  }

  async function setCurrentSong(song: Song) {
    currentSong.value = song
    isPlaying.value = true
    addRecentlyPlayed(song)

    // 记录播放历史
    try {
      const userId = getCurrentUserId()
      await fetch('/api/music/record-play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, song_fp: song.fingerprint })
      })
    } catch (error) {
      // 静默失败，不影响播放体验
    }
  }

  function togglePlay() {
    isPlaying.value = !isPlaying.value
  }

  /**
   * 切换播放模式
   */
  function togglePlayMode() {
    const modes: PlayMode[] = ['sequence', 'loop', 'random'];
    const currentIndex = modes.indexOf(playMode.value);
    playMode.value = modes[(currentIndex + 1) % modes.length];
  }

  /**
   * 播放下一首
   */
  function playNext() {
    if (songs.value.length === 0) return;
    if (!currentSong.value) {
      setCurrentSong(songs.value[0]);
      return;
    }

    if (playMode.value === 'random') {
      const randomIndex = Math.floor(Math.random() * songs.value.length);
      setCurrentSong(songs.value[randomIndex]);
      return;
    }

    const currentIndex = songs.value.findIndex(s => s.fingerprint === currentSong.value?.fingerprint);
    const nextIndex = (currentIndex + 1) % songs.value.length;
    setCurrentSong(songs.value[nextIndex]);
  }

  /**
   * 播放上一首
   */
  function playPrev() {
    if (songs.value.length === 0) return;
    if (!currentSong.value) {
      setCurrentSong(songs.value[0]);
      return;
    }

    const currentIndex = songs.value.findIndex(s => s.fingerprint === currentSong.value?.fingerprint);
    const prevIndex = (currentIndex - 1 + songs.value.length) % songs.value.length;
    setCurrentSong(songs.value[prevIndex]);
  }

  async function fetchSongs() {
    const userId = getCurrentUserId()
    try {
      const response = await fetch(`/api/music/list?user_id=${encodeURIComponent(userId)}`)
      if (!response.ok) throw new Error('获取音乐列表失败')
      const data = await response.json()
      songs.value = data
    } catch (error) {
      console.error('fetchSongs error:', error)
    }
  }

  async function fetchLikedSongs() {
    const userId = getCurrentUserId()
    try {
      const response = await fetch(`/api/music/likes?user_id=${encodeURIComponent(userId)}`)
      if (!response.ok) throw new Error('获取喜欢列表失败')
      const data = await response.json()
      likedSongs.value = data
    } catch (error) {
      console.error('fetchLikedSongs error:', error)
    }
  }

  async function toggleLike(songFp: string) {
    const userId = getCurrentUserId()
    try {
      const response = await fetch('/api/music/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, song_fp: songFp })
      })
      if (!response.ok) throw new Error('操作失败')

      const result = await response.json()
      const isLiked = result.is_liked === 1

      const song = songs.value.find(s => s.fingerprint === songFp)
      if (song) song.is_liked = isLiked ? 1 : 0

      if (isLiked) {
        await fetchLikedSongs()
      } else {
        likedSongs.value = likedSongs.value.filter(s => s.fingerprint !== songFp)
      }

      return isLiked
    } catch (error) {
      console.error('toggleLike error:', error)
      return false
    }
  }

  return {
    songs,
    likedSongs,
    currentSong,
    isPlaying,
    playMode,
    currentSongUrl,
    getCurrentUserId,
    setCurrentSong,
    togglePlay,
    togglePlayMode,
    playNext,
    playPrev,
    fetchSongs,
    fetchLikedSongs,
    toggleLike
  }
})
