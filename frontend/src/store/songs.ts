// 引入defineStore用于创建store
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Song } from '@/types/song'
import { getUserId } from '@/utils/userId'

/**
 * 歌曲管理仓库 (Songs Store)
 * 职责：专门管理歌曲数据、当前播放状态等
 */
export const useSongsStore = defineStore('songs', () => {
  // --- State ---
  const songs = ref<Song[]>([]) // 歌曲列表
  const likedSongs = ref<Song[]>([]) // 喜欢的歌曲列表
  const favoritedSongs = ref<Song[]>([]) // 收藏的歌曲列表
  const currentSong = ref<Song | null>(null) // 当前播放歌曲
  const isPlaying = ref(false) // 是否正在播放

  // --- Getters ---
  const currentSongUrl = computed(() => {
    return currentSong.value ? currentSong.value.url : ''
  })

  // --- Actions ---

  /**
   * 获取用户ID（带默认值 default）
   */
  function getCurrentUserId(): string {
    try {
      return getUserId()
    } catch {
      return 'default'
    }
  }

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
   * 获取歌曲列表（带用户喜欢/收藏状态）
   */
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

  /**
   * 获取喜欢列表
   */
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

  /**
   * 获取收藏列表
   */
  async function fetchFavoritedSongs() {
    const userId = getCurrentUserId()
    try {
      const response = await fetch(`/api/music/favorites?user_id=${encodeURIComponent(userId)}`)
      if (!response.ok) throw new Error('获取收藏列表失败')
      const data = await response.json()
      favoritedSongs.value = data
    } catch (error) {
      console.error('fetchFavoritedSongs error:', error)
    }
  }

  /**
   * 切换喜欢状态
   * @param songId 歌曲ID
   */
  async function toggleLike(songId: number) {
    const userId = getCurrentUserId()
    try {
      const response = await fetch('/api/music/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, song_id: songId })
      })
      if (!response.ok) throw new Error('操作失败')

      const result = await response.json()
      const isLiked = result.is_liked === 1

      // 更新歌曲列表中的状态
      const song = songs.value.find(s => s.id === songId)
      if (song) song.is_liked = isLiked ? 1 : 0

      // 更新喜欢列表
      if (isLiked) {
        await fetchLikedSongs()
      } else {
        likedSongs.value = likedSongs.value.filter(s => s.id !== songId)
      }

      return isLiked
    } catch (error) {
      console.error('toggleLike error:', error)
      return false
    }
  }

  /**
   * 切换收藏状态
   * @param songId 歌曲ID
   */
  async function toggleFavorite(songId: number) {
    const userId = getCurrentUserId()
    try {
      const response = await fetch('/api/music/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, song_id: songId })
      })
      if (!response.ok) throw new Error('操作失败')

      const result = await response.json()
      const isFavorited = result.is_favorited === 1

      // 更新歌曲列表中的状态
      const song = songs.value.find(s => s.id === songId)
      if (song) song.is_favorited = isFavorited ? 1 : 0

      // 更新收藏列表
      if (isFavorited) {
        await fetchFavoritedSongs()
      } else {
        favoritedSongs.value = favoritedSongs.value.filter(s => s.id !== songId)
      }

      return isFavorited
    } catch (error) {
      console.error('toggleFavorite error:', error)
      return false
    }
  }

  // 最后必须把要暴露的属性和方法 return 出来
  return {
    songs,
    likedSongs,
    favoritedSongs,
    currentSong,
    isPlaying,
    currentSongUrl,
    setCurrentSong,
    togglePlay,
    fetchSongs,
    fetchLikedSongs,
    fetchFavoritedSongs,
    toggleLike,
    toggleFavorite
  }
})