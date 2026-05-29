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
  const loading = ref(false)
  const error = ref<string | null>(null)
  const playHistory = ref<string[]>([]) // 播放历史栈（fingerprint），用于随机模式回退
  const playHistoryIndex = ref(-1)
  const queuePanelVisible = ref(false)
  const likedSet = ref<Record<string, boolean>>({})

  // DJ 解说相关状态
  const djCommentary = ref<string | null>(null)
  const djVisible = ref(false)

  // AI 聊天面板状态
  const aiChatVisible = ref(false)

  // --- Getters ---
  const currentSongUrl = computed(() => {
    return currentSong.value ? currentSong.value.url : ''
  })

  const currentIndex = computed(() => {
    if (!currentSong.value) return -1
    return songs.value.findIndex(s => s.fingerprint === currentSong.value?.fingerprint)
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

    // 同步 URL：/play?song=fingerprint
    const url = new URL(window.location.href)
    url.pathname = '/play'
    url.searchParams.set('song', song.fingerprint)
    window.history.replaceState(null, '', url.toString())

    // 维护播放历史栈
    playHistory.value.push(song.fingerprint)
    if (playHistory.value.length > 100) playHistory.value.shift()
    playHistoryIndex.value = playHistory.value.length - 1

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

    // 循环模式：由调用方（AudioControlsComponent）处理重播
    // 这里也支持：如果外部直接调用 playNext，则跳到下一首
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
   * 播放上一首（随机模式下从历史栈回退）
   */
  function playPrev() {
    if (songs.value.length === 0) return;
    if (!currentSong.value) {
      setCurrentSong(songs.value[0]);
      return;
    }

    if (playMode.value === 'random' && playHistoryIndex.value > 0) {
      playHistoryIndex.value--;
      const fp = playHistory.value[playHistoryIndex.value];
      const song = songs.value.find(s => s.fingerprint === fp);
      if (song) {
        currentSong.value = song;
        isPlaying.value = true;
        return;
      }
    }

    const currentIndex = songs.value.findIndex(s => s.fingerprint === currentSong.value?.fingerprint);
    const prevIndex = (currentIndex - 1 + songs.value.length) % songs.value.length;
    setCurrentSong(songs.value[prevIndex]);
  }

  async function fetchSongs() {
    // 去重保护：正在加载或已有数据时跳过
    if (loading.value) return
    if (songs.value.length > 0) return

    const userId = getCurrentUserId()
    loading.value = true
    error.value = null
    try {
      const response = await fetch(
        `/api/music/list?user_id=${encodeURIComponent(userId)}`
      )
      if (!response.ok) throw new Error('获取音乐列表失败')
      const result = await response.json()

      // 兼容旧格式（直接数组）和新格式（分页对象）
      const allSongs: Song[] = Array.isArray(result) ? result : result.data

      songs.value = allSongs
      // 同步 likedSet
      const set: Record<string, boolean> = {}
      for (const s of allSongs) {
        set[s.fingerprint] = !!s.is_liked
      }
      likedSet.value = set
    } catch (e) {
      error.value = e instanceof Error ? e.message : '获取音乐列表失败'
    } finally {
      loading.value = false
    }
  }

  async function fetchLikedSongs() {
    const userId = getCurrentUserId()
    try {
      const response = await fetch(`/api/music/likes?user_id=${encodeURIComponent(userId)}`)
      if (!response.ok) throw new Error('获取喜欢列表失败')
      const data = await response.json()
      likedSongs.value = data
      // 同步 likedSet（标记所有喜欢的歌曲）
      for (const s of data) {
        likedSet.value = { ...likedSet.value, [s.fingerprint]: true }
      }
    } catch (e) {
      console.error('fetchLikedSongs error:', e)
    }
  }

  // --- Queue Management ---

  function toggleQueuePanel() {
    queuePanelVisible.value = !queuePanelVisible.value
  }

  /**
   * 添加歌曲到队列末尾
   * 如果歌曲已在队列中，不重复添加
   */
  function addToQueue(song: Song) {
    const exists = songs.value.some(s => s.fingerprint === song.fingerprint)
    if (!exists) {
      songs.value = [...songs.value, song]
    }
  }

  function removeFromQueue(index: number) {
    if (index < 0 || index >= songs.value.length) return
    const removed = songs.value[index]
    songs.value = songs.value.filter((_, i) => i !== index)
    // 如果移除的是当前播放歌曲，播放下一首
    if (removed.fingerprint === currentSong.value?.fingerprint) {
      if (songs.value.length > 0) {
        const nextIdx = Math.min(index, songs.value.length - 1)
        setCurrentSong(songs.value[nextIdx])
      } else {
        currentSong.value = null
        isPlaying.value = false
      }
    }
  }

  function moveToNext(index: number) {
    if (index < 0 || index >= songs.value.length) return
    const curIdx = currentIndex.value
    if (curIdx < 0) return
    const song = songs.value[index]
    // 移除当前位置，插入到当前播放歌曲之后
    const filtered = songs.value.filter((_, i) => i !== index)
    const insertIdx = filtered.findIndex(s => s.fingerprint === currentSong.value?.fingerprint)
    const newSongs = [...filtered.slice(0, insertIdx + 1), song, ...filtered.slice(insertIdx + 1)]
    songs.value = newSongs
  }

  function reorderQueue(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return
    const newSongs = [...songs.value]
    const [moved] = newSongs.splice(fromIndex, 1)
    newSongs.splice(toIndex, 0, moved)
    songs.value = newSongs
  }

  function toggleAiChat() {
    aiChatVisible.value = !aiChatVisible.value
  }

  async function fetchDjCommentary(song: { title: string; artist: string; album?: string | null }) {
    try {
      const res = await fetch('/api/ai/dj-commentary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          song: { title: song.title, artist: song.artist, album: song.album },
          previousSong: currentSong.value ? { title: currentSong.value.title, artist: currentSong.value.artist } : undefined
        })
      })
      if (!res.ok) return
      const data = await res.json()
      if (data.commentary) {
        djCommentary.value = data.commentary
        djVisible.value = true
      }
    } catch {
      // 静默失败，DJ 解说不是关键功能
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

      // 更新 songs 列表中的 is_liked（不可变更新）
      songs.value = songs.value.map(s =>
        s.fingerprint === songFp ? { ...s, is_liked: isLiked ? 1 : 0 } : s
      )

      // 更新全局 likedSet
      likedSet.value = { ...likedSet.value, [songFp]: isLiked }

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
    likedSet,
    currentSong,
    isPlaying,
    playMode,
    loading,
    error,
    currentSongUrl,
    currentIndex,
    queuePanelVisible,
    djCommentary,
    djVisible,
    aiChatVisible,
    getCurrentUserId,
    setCurrentSong,
    togglePlay,
    togglePlayMode,
    playNext,
    playPrev,
    fetchSongs,
    fetchLikedSongs,
    toggleLike,
    toggleQueuePanel,
    addToQueue,
    removeFromQueue,
    moveToNext,
    reorderQueue,
    toggleAiChat,
    fetchDjCommentary,
  }
})
