<template>
  <div class="music-admin-container">
    <h2>🎵 批量音乐拖拽上传</h2>

    <div 
      class="drop-zone" 
      :class="{ 'is-dragover': isDragging }"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
      @click="triggerFileInput"
    >
      <div class="drop-content">
        <span class="icon">📁</span>
        <p>点击选择音乐文件，或将文件拖拽到此处</p>
        <p class="sub-text">支持多选，自动识别歌名和歌手</p>
      </div>
      <input 
        type="file" 
        multiple 
        accept="audio/*" 
        ref="fileInputRef" 
        style="display: none" 
        @change="handleFileSelect" 
      />
    </div>

    <div v-if="uploadQueue.length > 0" class="queue-list">
      <h3>待上传列表 ({{ uploadQueue.length }})</h3>
      <ul>
        <li v-for="(item, index) in uploadQueue" :key="index" class="queue-item">
          <div class="info">
            <strong>{{ item.metadata.title }}</strong> 
            <span class="artist">- {{ item.metadata.artist }}</span>
            <span class="filename">({{ item.file.name }})</span>
          </div>
          <div class="actions">
            <span :class="['status', item.status]">{{ getStatusText(item.status) }}</span>
            <button @click="removeFile(index)" :disabled="isUploading" class="remove-btn">移除</button>
          </div>
        </li>
      </ul>

      <button @click="uploadAll" :disabled="isUploading" class="upload-btn">
        {{ isUploading ? '正在批量上传...' : '确认全部上传' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts" name="Admin">
import { ref } from 'vue';
// 直接引入 parseBlob，完美适配现代浏览器和 Vite
import { parseBlob } from 'music-metadata';

interface MusicMetadata {
  title: string;
  artist: string;
  album: string;
}

interface UploadItem {
  file: File;
  metadata: MusicMetadata;
  status: 'pending' | 'uploading' | 'success' | 'error';
}

const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isUploading = ref(false);
const uploadQueue = ref<UploadItem[]>([]);

// 💡 核心更新：使用 music-metadata 的 parseBlob
const parseAudioTags = async (file: File): Promise<MusicMetadata> => {
  const fallbackMeta = {
    title: file.name.replace(/\.[^/.]+$/, ""), // 默认用文件名去掉后缀当歌名
    artist: '未知歌手',
    album: '未知专辑'
  };

  try {
    // File 对象本质上就是 Blob，直接传给 parseBlob 即可
    const metadata = await parseBlob(file);
    const { common } = metadata; // common 里面包含了最常用的通用信息
    
    return {
      title: common.title || fallbackMeta.title,
      artist: common.artist || fallbackMeta.artist,
      album: common.album || fallbackMeta.album
    };
  } catch (error) {
    console.warn(`解析 ${file.name} 的标签失败，将使用默认信息:`, error);
    return fallbackMeta;
  }
};


const processFiles = async (files: FileList | File[]) => {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (!file.type.startsWith('audio/')) {
      alert(`文件 ${file.name} 不是音频文件，已跳过。`);
      continue;
    }

    const metadata = await parseAudioTags(file);
    uploadQueue.value.push({ file, metadata, status: 'pending' });
  }
};

const triggerFileInput = () => fileInputRef.value?.click();

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files) processFiles(target.files);
  if (fileInputRef.value) fileInputRef.value.value = '';
};

const handleDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (event.dataTransfer?.files) processFiles(event.dataTransfer.files);
};

const removeFile = (index: number) => uploadQueue.value.splice(index, 1);

const uploadAll = async () => {
  isUploading.value = true;
  const pendingItems = uploadQueue.value.filter(item => item.status !== 'success');

  for (const item of pendingItems) {
    item.status = 'uploading';
    
    const formData = new FormData();
    formData.append('title', item.metadata.title);
    formData.append('artist', item.metadata.artist);
    formData.append('album', item.metadata.album);
    formData.append('musicFile', item.file);

    try {
      const response = await fetch('http://localhost:3000/api/admin/music/upload', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('上传失败');
      item.status = 'success';
    } catch (error) {
      console.error(`文件 ${item.file.name} 上传失败:`, error);
      item.status = 'error';
    }
  }
  isUploading.value = false;
};

const getStatusText = (status: UploadItem['status']) => {
  const map = { pending: '待上传', uploading: '⏳ 上传中...', success: '✅ 成功', error: '❌ 失败' };
  return map[status];
};
</script>

<style scoped>
.music-admin-container {
  max-width: 600px;
  margin: 0 auto;
  font-family: sans-serif;
}

/* 拖拽区域样式 */
.drop-zone {
  border: 2px dashed #ccc;
  border-radius: 10px;
  padding: 40px 20px;
  text-align: center;
  background-color: #fafafa;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-bottom: 20px;
}

.drop-zone:hover, .drop-zone.is-dragover {
  border-color: #4CAF50;
  background-color: #f0fdf4;
}

.drop-content .icon {
  font-size: 48px;
  display: block;
  margin-bottom: 10px;
}

.drop-content .sub-text {
  font-size: 13px;
  color: #888;
}

/* 列表样式 */
.queue-list h3 {
  margin-bottom: 10px;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0 0 20px 0;
}

.queue-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #eee;
  border-radius: 6px;
  margin-bottom: 10px;
  background-color: #fff;
}

.info {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.info .artist { color: #666; font-size: 14px; }
.info .filename { color: #aaa; font-size: 12px; }

.actions {
  display: flex;
  align-items: center;
  gap: 15px;
}

.status { font-size: 13px; }
.status.pending { color: #888; }
.status.uploading { color: #e6a23c; }
.status.success { color: #67c23a; }
.status.error { color: #f56c6c; }

.remove-btn {
  background: none;
  border: none;
  color: #f56c6c;
  cursor: pointer;
}

.remove-btn:disabled { color: #ccc; cursor: not-allowed; }

.upload-btn {
  width: 100%;
  padding: 12px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  cursor: pointer;
}

.upload-btn:disabled {
  background-color: #a5d6a7;
  cursor: not-allowed;
}
</style>