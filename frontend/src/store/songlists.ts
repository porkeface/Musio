import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Songlist } from '@/types/song'

/**
 * 歌单管理仓库 (Songlists Store)
 * 职责：专门管理用户的自定义歌单数据
 */
export const useSonglistsStore = defineStore('songlists', () => {
  // --- State ---
  // 初始歌单数据 (从数据库加载前暂为空)
  const songlists = ref<Songlist[]>([])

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
      const response = await fetch('http://localhost:3000/api/songlists/list');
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
    console.log('SonglistsStore: Adding songlist', name);
    const sanitizedName = name.trim().replace(/\s+/g, '-');
    const newSonglist: Songlist = {
      id: Date.now().toString(),
      name: name.trim(),
      to: `/home/${sanitizedName.toLowerCase()}`,
    };

    try {
      const response = await fetch('http://localhost:3000/api/songlists/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSonglist)
      });
      if (!response.ok) throw new Error('同步歌单到后端失败');
      songlists.value.push(newSonglist);
    } catch (error) {
      console.error('addSonglist error:', error);
      // 即使后端失败，本地先加上去，或者给个提示
      songlists.value.push(newSonglist); 
    }
  }

  /**
   * 删除指定 ID 的歌单
   * @param id 歌单 ID
   */
  function deleteSonglist(id: string) {
    songlists.value = songlists.value.filter(list => list.id !== id)
  }

  // 后续可以添加从数据库同步的 action，例如：
  // async function fetchUserSonglists() { ... }

  return {
    songlists,
    songlistGroups,
    fetchSonglists,
    addSonglist,
    deleteSonglist
  }
})
