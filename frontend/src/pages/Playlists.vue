<template>
  <BaseLayout body-width="1000px" body-padding="30px">
    <div class="top-bar">
      <h2 class="section-title">
        <i class="fa-solid fa-layer-group"></i>
        属于你の歌单
      </h2>
      <div class="control">
        <button class="plain-icon-btn" title="创建歌单" @click="createSonglist()">
          <i class="fa-regular fa-plus"></i>
        </button>
        <button class="plain-icon-btn" title="导入歌单">
          <i class="fa-solid fa-right-from-bracket"></i>
        </button>
      </div>
    </div>

    <!-- 平铺展示歌单网格 -->
    <div class="playlist-grid">
      <div v-for="songlist in allSonglists" :key="songlist.id" class="playlist-card-wrapper">
        <RouterLink :to="`/playlists/${songlist.id}`" class="playlist-card">
          <div class="playlist-cover">
            <i class="fa-solid fa-compact-disc"></i>
            <div class="card-overlay">
              <i class="fa-solid fa-play"></i>
            </div>
          </div>
          <div class="playlist-info">
            <span class="playlist-name">{{ songlist.name }}</span>
            <span class="playlist-meta">歌单 · 共有 {{ songlist.song_count || 0 }} 首歌曲</span>
          </div>
        </RouterLink>
      </div>
    </div>

    <SonglistModal :isOpen="showModal" @update:isOpen="showModal = $event" @confirm="handleConfirmAdd" />
  </BaseLayout>
</template>

<script setup lang="ts" name="Playlists">
import { RouterLink } from 'vue-router';
import { ref, computed, onMounted } from 'vue';
import { useSonglistsStore } from '@/store/songlists';
import SonglistModal from '@/components/SongListModal.vue'
import BaseLayout from '@/components/BaseLayout.vue';

const songlistsStore = useSonglistsStore();
const showModal = ref(false);

// 扁平化所有歌单
const allSonglists = computed(() => {
  return songlistsStore.songlistGroups.flat();
});

onMounted(() => {
  songlistsStore.fetchSonglists();
});

const createSonglist = () => {
  showModal.value = true;
};

const handleConfirmAdd = (name: string) => {
  songlistsStore.addSonglist(name);
};
</script>

<style scoped>
.top-bar {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30px;
  padding: 0 10px;
}

.section-title {
  font-size: 22px;
  color: white;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 15px;
}

.section-title i {
  color: #ff9b9b;
}

.control {
  display: flex;
  gap: 15px;
}

.plain-icon-btn {
  background: none;
  border: none;
  color: white;
  font-size: 22px;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
}

.plain-icon-btn:hover {
  color: rgba(255, 255, 255, 0.6);
  transform: scale(1.2);
  text-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

/* 歌单网格 */
.playlist-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 24px;
  width: 100%;
}

.playlist-card {
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 16px;
  text-decoration: none;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.playlist-card:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateY(-10px);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.3);
}

.playlist-cover {
  width: 100%;
  aspect-ratio: 1;
  background: linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  margin-bottom: 16px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
}

.playlist-cover i.fa-compact-disc {
  font-size: 60px;
  color: white;
  opacity: 0.8;
  filter: drop-shadow(0 4px 10px rgba(0,0,0,0.1));
}

.card-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: all 0.3s;
}

.card-overlay i.fa-play {
  font-size: 30px;
  color: white;
  transform: scale(0.8);
  transition: all 0.3s;
}

.playlist-card:hover .card-overlay {
  opacity: 1;
}

.playlist-card:hover .card-overlay i {
  transform: scale(1);
}

.playlist-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.playlist-name {
  color: white;
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-meta {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}

@media (max-width: 600px) {
  .playlist-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 15px;
  }
  .playlist-card {
    padding: 12px;
  }
}
</style>
