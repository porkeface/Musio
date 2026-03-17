<template>
  <BaseLayout :background-color="'rgba(127, 133, 127, 0.4)'" :padding="'10px'">
    <div class="top-bar">
      <button class="back-btn" @click="goBack">
        <i class="fa-solid fa-arrow-left"></i>
      </button>
      <span class="title">{{ playlistName }}</span>
      <button v-if="canDelete" class="delete-btn" @click="handleDeletePlaylist">
        <i class="fa-solid fa-trash"></i>
      </button>
    </div>

    <main class="song-list">
      <div v-if="songs.length === 0" class="empty-tip">歌单中还没有歌曲</div>
      <div v-for="song in songs" :key="song.id" class="song-item" @click="playSong(song)">
        <span class="song-title">{{ song.title }}-{{ song.artist }}</span>
        <div class="controls">
          <button class="favorite-btn" :class="{ 'is-liked': song.is_liked }" @click.stop="handleToggleLike(song)">
            <i :class="song.is_liked ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
          </button>
          <button class="favorite-btn" @click.stop="removeFromPlaylist(song.id)">
            <i class="fa-solid fa-minus"></i>
          </button>
        </div>
      </div>
    </main>
  </BaseLayout>
</template>

<script setup lang="ts" name="PlaylistDetail">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import { useSonglistsStore } from '@/store/songlists';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';

const route = useRoute();
const router = useRouter();
const songsStore = useSongsStore();
const songlistsStore = useSonglistsStore();

const playlistId = computed(() => route.params.id as string);
const songs = ref<Song[]>([]);

// 根据 ID 查找歌单名称
const playlistName = computed(() => {
  const list = songlistsStore.songlists.find(l => l.id === playlistId.value);
  return list ? list.name : '歌单详情';
});

// 是否可以删除（仅自定义歌单可删除）
const canDelete = computed(() => {
  return !playlistId.value.startsWith('default');
});

onMounted(async () => {
  await songlistsStore.fetchSonglists();
  songs.value = await songlistsStore.fetchPlaylistSongs(playlistId.value);
});

const playSong = (song: Song) => {
  songsStore.setCurrentSong(song);
};

const goBack = () => {
  router.back();
};

const handleToggleLike = async (song: Song) => {
  await songsStore.toggleLike(song.id);
  // 更新本地状态
  const s = songs.value.find(s => s.id === song.id);
  if (s) s.is_liked = s.is_liked ? 0 : 1;
};

const removeFromPlaylist = async (songId: number) => {
  if (confirm('确定要从歌单中移除这首歌曲吗？')) {
    const success = await songlistsStore.removeSongFromPlaylist(playlistId.value, songId);
    if (success) {
      songs.value = songs.value.filter(s => s.id !== songId);
    }
  }
};

const handleDeletePlaylist = async () => {
  if (confirm(`确定要删除歌单"${playlistName.value}"吗？`)) {
    await songlistsStore.deleteSonglist(playlistId.value);
    router.push('/home/songlist');
  }
};
</script>

<style scoped>
.top-bar {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
}

.back-btn, .delete-btn {
  background: none;
  border: none;
  color: white;
  font-size: 20px;
  cursor: pointer;
  padding: 5px 10px;
}

.back-btn:hover, .delete-btn:hover {
  color: rgba(255, 255, 255, 0.7);
}

.title {
  font-size: 20px;
  color: white;
  flex: 1;
}

.song-list {
  display: flex;
  flex-direction: column;
  row-gap: 10px;
  width: 100%;
  margin: 0 auto;
  padding: 15px;
  max-height: calc(100vh - 200px);
  overflow-y: auto;
  border-radius: 5px;
  background-color: rgba(74, 73, 73, 0.4);
}

.song-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: rgba(255, 255, 255, 0.5);
  padding: 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  color: #000;
}

.song-item:hover {
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.7);
  background-color: rgba(115, 169, 207, 0.6);
}

.song-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 16px;
}

.controls {
  display: flex;
  gap: 8px;
}

.favorite-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  color: #666;
  transition: color 0.2s;
}

.favorite-btn:hover {
  color: #ff4757;
}

.favorite-btn.is-liked {
  color: #ff4757;
}

.empty-tip {
  text-align: center;
  color: rgba(255, 255, 255, 0.6);
  padding: 40px;
}
</style>