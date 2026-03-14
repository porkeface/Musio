<template>
  <BaseSongList :show-placeholder="true">
    <template #controls="{ song }">
      <button 
        class="favorite-btn" 
        @click="downloadSong(song.url)"
        :disabled="downloading"
      >
        <i 
          class="fa-regular" 
          :class="downloading ? 'fa-spinner fa-spin' : 'fa-arrow-down'"
        ></i>
      </button>
    </template>
  </BaseSongList>
</template>

<script lang="ts" setup name="Download">
import BaseSongList from '@/components/BaseSongList.vue';
import { ref } from 'vue';
import type { Song } from '@/types/song';

const downloading = ref(false);

const downloadSong = async (url: string) => {
  if (downloading.value) return;
  
  try {
    downloading.value = true;
    
    const fullUrl = `http://localhost:3000${url}`;
    const filename = url.split('/').pop() || 'downloaded_song.mp3';
    
    const response = await fetch(fullUrl);
    
    if (!response.ok) {
      throw new Error(`下载失败: ${response.status} ${response.statusText}`);
    }
    
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    window.URL.revokeObjectURL(downloadUrl);
    
  } catch (error) {
    console.error('下载错误:', error);
    alert(`下载失败: ${error instanceof Error ? error.message : '未知错误'}`);
  } finally {
    downloading.value = false;
  }
}
</script>

<style scoped>
.favorite-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  /* font-size: 1.2em; */
  cursor: pointer;
  /* padding: 5px; */
  border-radius: 5px;
  transition: all 0.3s ease;
}

.favorite-btn:hover:not(:disabled) {
  color: rgba(115, 169, 207, 0.8);
  background-color: rgba(255, 255, 255, 0.1);
}

.favorite-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

/* 手机端样式（屏幕宽度小于 px） */
@media (orientation: portrait) {

  .song-list {
    width: 80%; /* 手机端增加宽度 */
    height: 60vh; /* 这里用视高vh比较有效 */
    padding: 10px; /* 减少内边距 */
  }
}
</style>