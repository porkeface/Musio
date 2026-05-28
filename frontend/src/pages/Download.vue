<template>
  <BaseLayout body-width="fit-content" body-padding="25px 5px">
    <BaseSongList :show-placeholder="true">
      <template #controls="{ song }">
        <button
          class="favorite-btn"
          @click="downloadSong(song)"
          :disabled="downloading"
        >
          <i 
            class="fa-regular" 
            :class=" 'fa-arrow-down'"
          ></i>
        </button>
      </template>
    </BaseSongList>
  </BaseLayout>
</template>

<script lang="ts" setup name="Download">
import BaseLayout from '@/components/BaseLayout.vue';
import BaseSongList from '@/components/BaseSongList.vue';
import { ref } from 'vue';
import type { Song } from '@/types/song';
import { useToast } from '@/composables/useToast';

const { error: showError } = useToast();

const downloading = ref(false);

const downloadSong = async (song: Song) => {
  if (downloading.value) return;

  try {
    downloading.value = true;

    // 用 title-artist.format 构造文件名，并过滤非法字符
    const format = song.format || 'mp3';
    const artist = (song.artist || '未知歌手').replace(/[\\/:*?"<>|]/g, '');
    const title = song.title.replace(/[\\/:*?"<>|]/g, '');
    const filename = `${title}-${artist}.${format}`;

    const response = await fetch(song.url);
    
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
    showError(`下载失败: ${error instanceof Error ? error.message : '未知错误'}`);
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
  font-size: 1.2em;
  cursor: pointer;
  border-radius: 5px;
  transition: all 0.3s ease;
  box-sizing: border-box;
  display: flex;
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
