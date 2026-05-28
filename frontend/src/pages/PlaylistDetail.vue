<template>
  <BaseLayout body-width="1000px" body-padding="20px">
    <!-- 顶部英雄区域 -->
    <div class="playlist-hero">
      <div class="hero-main">
        <button class="back-btn" aria-label="返回" @click="goBack">
          <i class="fa-solid fa-arrow-left"></i>
        </button>
        <div class="playlist-icon-box">
          <i class="fa-solid fa-list-music"></i>
        </div>
        <div class="hero-text">
          <h1 class="main-title">{{ playlistName }}</h1>
          <div class="stats">
            <span class="count">{{ songs.length }} 首歌曲</span>
          </div>
        </div>
      </div>
      <div class="hero-actions">
        <button v-if="canDelete" class="delete-btn" aria-label="删除歌单" @click="handleDeletePlaylist">
          <i class="fa-solid fa-trash"></i>
          删除歌单
        </button>
      </div>
    </div>

    <!-- 歌曲列表 -->
    <div class="song-list-wrapper">
      <div v-if="songs.length > 0" class="list-header">
        <span class="col-idx">#</span>
        <span class="col-title">标题</span>
        <span class="col-artist">歌手</span>
        <span class="col-action">操作</span>
      </div>

      <main class="song-list-container">
        <div v-if="songs.length === 0" class="empty-tip">
          <i class="fa-solid fa-music"></i>
          <p>歌单中还没有歌曲</p>
          <p class="sub-tip">去音乐库添加喜欢的歌曲吧</p>
        </div>

        <div v-else class="song-list">
          <div
            v-for="(song, index) in songs"
            :key="song.fingerprint"
            class="song-row"
            :class="{ 'is-playing': songsStore.currentSong?.fingerprint === song.fingerprint }"
            @click="playSong(song)"
          >
            <div class="col-idx">{{ (index + 1).toString().padStart(2, '0') }}</div>
            <div class="col-title">
              <span class="song-name">{{ song.title }}</span>
              <span v-if="songsStore.currentSong?.fingerprint === song.fingerprint" class="playing-gif">
                <i></i><i></i><i></i>
              </span>
            </div>
            <div class="col-artist">{{ song.artist }}</div>
            <div class="col-action">
              <button
                class="action-btn"
                :class="{ 'active': songsStore.likedSet[song.fingerprint] }"
                @click.stop="handleToggleLike(song)"
              >
                <i :class="songsStore.likedSet[song.fingerprint] ? 'fa-solid fa-heart' : 'fa-regular fa-heart'"></i>
              </button>
              <button class="action-icon-btn" aria-label="添加到歌单" @click.stop="openPicker(song)">
                <i class="fa-regular fa-plus"></i>
              </button>
              <button class="action-btn" @click.stop="removeFromPlaylist(song.fingerprint)">
                <i class="fa-solid fa-minus"></i>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  </BaseLayout>
  <PlaylistPicker :show="showPicker" :song="pickerSong" @close="showPicker = false" />
</template>

<script setup lang="ts" name="PlaylistDetail">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import { useSonglistsStore } from '@/store/songlists';
import type { Song } from '@/types/song';
import BaseLayout from '@/components/BaseLayout.vue';
import PlaylistPicker from '@/components/PlaylistPicker.vue';

const route = useRoute();
const router = useRouter();
const songsStore = useSongsStore();
const songlistsStore = useSonglistsStore();

const playlistId = computed(() => route.params.id as string);
const songs = ref<Song[]>([]);

const showPicker = ref(false);
const pickerSong = ref<Song | null>(null);
const openPicker = (song: Song) => { pickerSong.value = song; showPicker.value = true; };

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
  await songsStore.toggleLike(song.fingerprint);
};

const removeFromPlaylist = async (songFp: string) => {
  if (confirm('确定要从歌单中移除这首歌曲吗？')) {
    const success = await songlistsStore.removeSongFromPlaylist(playlistId.value, songFp);
    if (success) {
      songs.value = songs.value.filter(s => s.fingerprint !== songFp);
    }
  }
};

const handleDeletePlaylist = async () => {
  if (confirm(`确定要删除歌单"${playlistName.value}"吗？`)) {
    await songlistsStore.deleteSonglist(playlistId.value);
    router.push('/playlists');
  }
};
</script>

<style scoped>
/* 英雄区域 */
.playlist-hero {
  padding: 20px 24px;
  background: linear-gradient(to bottom, rgba(160, 220, 255, 0.1) 0%, transparent 100%);
  border-radius: 20px 20px 0 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  box-sizing: border-box;
}

.hero-main {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  transition: all 0.3s;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-2px);
}

.playlist-icon-box {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #a0dcff 0%, #60b4ff 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(96, 180, 255, 0.2);
  flex-shrink: 0;
}

.playlist-icon-box i {
  font-size: 28px;
  color: white;
}

.hero-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.main-title {
  font-size: 22px;
  font-weight: 800;
  color: var(--text-primary);
  margin: 0;
}

.stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.hero-actions {
  display: flex;
  gap: 12px;
}

.delete-btn {
  padding: 8px 20px;
  background: rgba(255, 107, 107, 0.2);
  border: 1px solid rgba(255, 107, 107, 0.3);
  border-radius: 20px;
  color: #ff6b6b;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.delete-btn:hover {
  background: rgba(255, 107, 107, 0.3);
  border-color: rgba(255, 107, 107, 0.5);
}

/* 列表包装器 */
.song-list-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  padding: 0 10px;
  box-sizing: border-box;
}

.list-header {
  display: flex;
  padding: 15px 24px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  border-bottom: 1px solid var(--border);
}

/* 独立滚动的列表容器 */
.song-list-container {
  max-height: calc(100vh - 280px);
  overflow-y: auto;
  padding-right: 4px;
}

.song-list-container::-webkit-scrollbar {
  width: 4px;
}

.song-list-container::-webkit-scrollbar-track {
  background: transparent;
}

.song-list-container::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 10px;
}

.song-list-container::-webkit-scrollbar-thumb:hover {
  background: var(--border-strong);
}

.song-list {
  display: flex;
  flex-direction: column;
  padding: 10px 0;
}

.song-row {
  display: flex;
  align-items: center;
  padding: 12px 24px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--text-secondary);
}

.song-row:hover {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
}

.song-row.is-playing {
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.05);
}

.col-idx {
  width: 40px;
  font-family: monospace;
  font-size: 13px;
  opacity: 0.4;
}

.col-title {
  flex: 2;
  display: flex;
  align-items: center;
  gap: 15px;
  font-weight: 600;
  min-width: 0;
}

.song-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.col-artist {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
}

.col-action {
  width: 80px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.playing-gif {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 12px;
}

.playing-gif i {
  width: 2px;
  background: #ff6b6b;
  animation: equalize 0.8s infinite;
}

@keyframes equalize {
  0% { height: 3px; }
  50% { height: 12px; }
  100% { height: 3px; }
}

.action-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 16px;
  cursor: pointer;
  transition: 0.3s;
  padding: 4px;
}

.action-btn:hover {
  color: #ff6b6b;
  transform: scale(1.1);
}

.action-btn.active {
  color: #ff6b6b;
}

.action-icon-btn {
  background: none;
  border: none;
  color: var(--text-muted);
  font-size: 16px;
  cursor: pointer;
  padding: 4px;
  transition: all 0.2s;
}

.action-icon-btn:hover {
  color: var(--text-primary);
  transform: scale(1.15);
}

.empty-tip {
  padding: 100px 0;
  text-align: center;
  color: var(--text-muted);
}

.empty-tip i {
  font-size: 48px;
  margin-bottom: 16px;
}

.sub-tip {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 8px;
}

@media (max-width: 768px) {
  .col-artist {
    display: none;
  }
}
</style>