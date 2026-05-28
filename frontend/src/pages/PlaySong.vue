<template>
  <div class="play-song-page">
    <div v-if="loading" class="play-loading">
      <i class="fa-solid fa-compact-disc fa-spin"></i>
      <span>正在加载歌曲...</span>
    </div>
    <div v-else-if="error" class="play-error">
      <i class="fa-solid fa-circle-exclamation"></i>
      <span>{{ error }}</span>
      <button class="go-home-btn" @click="$router.push('/')">
        <i class="fa-solid fa-house"></i>
        返回首页
      </button>
    </div>
    <div v-else class="play-success">
      <i class="fa-solid fa-circle-check"></i>
      <span>正在播放「{{ currentSong?.title }}」</span>
      <span class="play-artist">{{ currentSong?.artist }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSongsStore } from '@/store/songs';
import type { Song } from '@/types/song';

const route = useRoute();
const router = useRouter();
const songsStore = useSongsStore();

const loading = ref(true);
const error = ref('');
const currentSong = ref<Song | null>(null);
let redirectTimer: ReturnType<typeof setTimeout> | null = null;

onBeforeUnmount(() => {
  if (redirectTimer) clearTimeout(redirectTimer);
});

onMounted(async () => {
  const fingerprint = route.query.song as string;

  if (!fingerprint) {
    error.value = '缺少歌曲参数';
    loading.value = false;
    return;
  }

  try {
    // First try to find in already loaded songs
    let song = songsStore.songs.find(s => s.fingerprint === fingerprint);

    if (!song) {
      // Fetch from API
      const res = await fetch(`/api/music/by-fingerprint/${encodeURIComponent(fingerprint)}`);
      if (!res.ok) {
        if (res.status === 404) {
          error.value = '找不到这首歌曲';
        } else {
          error.value = '加载失败，请稍后重试';
        }
        loading.value = false;
        return;
      }
      const json = await res.json();
      song = json.data as Song;
    }

    if (song) {
      // Ensure the song is in the store's songs list so next/prev works
      const existsInStore = songsStore.songs.some(s => s.fingerprint === song!.fingerprint);
      if (!existsInStore) {
        songsStore.songs.unshift(song);
      }
      currentSong.value = song;
      await songsStore.setCurrentSong(song);
      // Short delay to show success state, then redirect
      redirectTimer = setTimeout(() => {
        router.push('/');
      }, 1500);
    } else {
      error.value = '找不到这首歌曲';
    }
  } catch (e) {
    error.value = e instanceof TypeError && e.message.includes('fetch')
      ? '网络错误，请检查连接'
      : '加载失败，请稍后重试';
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.play-song-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--bg-primary, #0a0a0a);
}

.play-loading,
.play-error,
.play-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  color: var(--text-primary, #f0f0f0);
  font-size: 18px;
}

.play-loading i {
  font-size: 48px;
  color: #a5d8ff;
}

.play-error i {
  font-size: 48px;
  color: #ff6b6b;
}

.play-success i {
  font-size: 48px;
  color: #51cf66;
}

.go-home-btn {
  margin-top: 12px;
  padding: 10px 24px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(255,255,255,0.1));
  background: var(--bg-surface, rgba(255,255,255,0.05));
  color: var(--text-primary, #f0f0f0);
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.go-home-btn:hover {
  background: rgba(255,255,255,0.15);
}

.play-artist {
  font-size: 14px;
  color: var(--text-secondary, rgba(255,255,255,0.5));
}
</style>
