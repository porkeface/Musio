import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Songlist, Song } from '@/types/song'
import { getUserId } from '@/utils/userId'
import { useToast } from '@/composables/useToast'

/**
 * 歌单管理仓库 (Songlists Store)
 * 职责：专门管理用户的自定义歌单数据
 */
export const useSonglistsStore = defineStore('songlists', () => {
  // --- State ---
  // 初始歌单数据 (从数据库加载前暂为空)
  const songlists = ref<Songlist[]>([])
  const currentPlaylistSongs = ref<Song[]>([]) // 当前歌单的歌曲列表

  // --- Getters ---
  // 将歌单分组，每组最多两个 (用于 SongList.vue 显示)
  const songlistGroups = computed(() => {
    const groups = []
    for (let i = 0; i < songlists.value.length; i += 2) {
      groups.push(songlists.value.slice(i, i + 2))
    }
    return groups
  })

  // --- Actions ---
  /**
   * 从后端获取歌单列表
   */
  async function fetchSonglists() {
    try {
      const response = await fetch('/api/songlists/list');
      if (!response.ok) throw new Error('获取歌单列表失败');
      const data = await response.json();
      songlists.value = data;
    } catch (error) {
      console.error('fetchSonglists error:', error);
    }
  }

  /**
   * 添加新歌单
   * @param name 歌单名称
   */
  async function addSonglist(name: string) {
    const { error: toastError } = useToast();
    const id = crypto.randomUUID();
    const newSonglist: Songlist = {
      id,
      name: name.trim(),
      to: `/playlists/${id}`,
    };

    try {
      const response = await fetch('/api/songlists/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSonglist)
      });
      if (!response.ok) throw new Error('创建歌单失败');
      // API 成功后再更新本地状态
      songlists.value = [...songlists.value, newSonglist];
    } catch (error) {
      console.error('addSonglist error:', error);
      toastError('创建歌单失败，请稍后重试');
    }
  }

  /**
   * 删除指定 ID 的歌单（同步到后端）
   * @param id 歌单 ID
   */
  async function deleteSonglist(id: string) {
    const { error: toastError } = useToast();
    try {
      const response = await fetch('/api/songlists/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (!response.ok) throw new Error('删除歌单失败');
      // API 成功后再更新本地状态
      songlists.value = songlists.value.filter(list => list.id !== id);
    } catch (error) {
      console.error('deleteSonglist error:', error);
      toastError('删除歌单失败，请稍后重试');
    }
  }

  /**
   * 更新歌单名称
   * @param id 歌单 ID
   * @param name 新名称
   */
  async function updateSonglistName(id: string, name: string) {
    try {
      const response = await fetch('/api/songlists/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name })
      });
      if (!response.ok) throw new Error('更新歌单失败');
      // 不可变更新
      songlists.value = songlists.value.map(s =>
        s.id === id ? { ...s, name } : s
      );
    } catch (error) {
      console.error('updateSonglistName error:', error);
    }
  }

  /**
   * 获取歌单中的歌曲列表
   * @param playlistId 歌单 ID
   */
  async function fetchPlaylistSongs(playlistId: string) {
    const userId = getUserId();
    try {
      const response = await fetch(`/api/songlists/songs/${playlistId}?user_id=${encodeURIComponent(userId)}`);
      if (!response.ok) throw new Error('获取歌单歌曲失败');
      const data = await response.json();
      currentPlaylistSongs.value = data;
      return data;
    } catch (error) {
      console.error('fetchPlaylistSongs error:', error);
      return [];
    }
  }

  /**
   * 添加歌曲到歌单
   * @param playlistId 歌单 ID
   * @param songFp 歌曲 fingerprint
   */
  async function addSongToPlaylist(playlistId: string, songFp: string) {
    try {
      const response = await fetch('/api/songlists/add-song', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlist_id: playlistId, song_fp: songFp })
      });
      if (!response.ok) throw new Error('添加到歌单失败');
      return true;
    } catch (error) {
      console.error('addSongToPlaylist error:', error);
      return false;
    }
  }

  /**
   * 从歌单移除歌曲
   * @param playlistId 歌单 ID
   * @param songFp 歌曲 fingerprint
   */
  async function removeSongFromPlaylist(playlistId: string, songFp: string) {
    try {
      const response = await fetch('/api/songlists/remove-song', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlist_id: playlistId, song_fp: songFp })
      });
      if (!response.ok) throw new Error('从歌单移除失败');
      // 从当前歌单歌曲列表中移除
      currentPlaylistSongs.value = currentPlaylistSongs.value.filter(s => s.fingerprint !== songFp);
      return true;
    } catch (error) {
      console.error('removeSongFromPlaylist error:', error);
      return false;
    }
  }

  return {
    songlists,
    currentPlaylistSongs,
    songlistGroups,
    fetchSonglists,
    addSonglist,
    deleteSonglist,
    updateSonglistName,
    fetchPlaylistSongs,
    addSongToPlaylist,
    removeSongFromPlaylist
  }
})