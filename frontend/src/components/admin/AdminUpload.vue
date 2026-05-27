<template>
  <div class="admin-upload">
    <button
      type="button"
      class="drop-zone-btn"
      @click="triggerFileInput"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="handleDrop"
    >
      <div class="drop-zone" :class="{ 'is-dragover': isDragging }">
        <div class="drop-content">
          <span class="icon"><i class="fa-solid fa-cloud-arrow-up"></i></span>
          <p>点击选择音乐文件，或将文件拖拽到此处</p>
          <p class="sub-text">支持多选，自动识别歌名和歌手</p>
          <p class="file-info">单个文件最大 100MB</p>
        </div>
      </div>
    </button>
    <input
      type="file"
      multiple
      ref="fileInputRef"
      style="display: none"
    />

    <div v-if="uploadQueue.length > 0" class="queue-list">
      <h3>待上传列表 ({{ uploadQueue.length }})</h3>
      <ul>
        <li v-for="(item, index) in uploadQueue" :key="index" class="queue-item">
          <div class="info">
            <span class="filename">{{ item.file.name }}</span>
            <span class="filesize">{{ formatFileSize(item.file.size) }}</span>
            <div class="actions">
              <span :class="['status', item.status]">{{ getStatusText(item.status) }}</span>
              <span v-if="item.status === 'uploading'" class="progress-percent">{{ item.progress }}%</span>
              <button @click="removeFile(index)" :disabled="isUploading" class="remove-btn">移除</button>
            </div>
          </div>
          <div v-if="item.status === 'uploading'" class="progress-bar-container">
            <div class="progress-bar" :style="{ width: item.progress + '%' }"></div>
          </div>
        </li>
      </ul>

      <button
        @click="uploadAll"
        :disabled="isUploading || uploadQueue.length === 0"
        class="upload-btn"
      >
        {{ isUploading ? `正在上传 (${uploadingCount}/${uploadQueue.length})...` : '确认全部上传' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { parseBlob } from 'music-metadata';
import type { AdminFileItem, UploadStatus } from '@/types/song';

interface MusicMetadata {
  title: string;
  artist: string;
  album: string;
}

const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isUploading = ref(false);
const uploadQueue = ref<AdminFileItem[]>([]);

const uploadingCount = computed(() => {
  return uploadQueue.value.filter((item) => item.status === 'uploading').length;
});

onMounted(() => {
  nextTick(() => {
    if (fileInputRef.value) {
      fileInputRef.value.addEventListener('change', handleFileSelect);
    }
  });
});

onBeforeUnmount(() => {
  if (fileInputRef.value) {
    fileInputRef.value.removeEventListener('change', handleFileSelect);
  }
});

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

const parseAudioTags = async (file: File): Promise<MusicMetadata> => {
  const fallbackMeta = {
    title: file.name.replace(/\.[^/.]+$/, ''),
    artist: '未知歌手',
    album: '未知专辑',
  };
  try {
    const metadata = await parseBlob(file);
    const { common } = metadata;
    return {
      title: common.title || fallbackMeta.title,
      artist: common.artist || fallbackMeta.artist,
      album: common.album || fallbackMeta.album,
    };
  } catch {
    return fallbackMeta;
  }
};

const validateFile = (file: File): { valid: boolean; error?: string } => {
  const allowedExtensions = ['.mp3', '.mp4', '.wav', '.ogg', '.flac', '.aac', '.webm', '.m4a', '.wma', '.aiff'];
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
  const allowedMimes = [
    'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg',
    'audio/flac', 'audio/aac', 'audio/webm', 'audio/m4a',
    'audio/x-wav', 'audio/x-flac', 'audio/wma', 'audio/x-aiff',
  ];
  const maxSize = 100 * 1024 * 1024;

  if (!allowedExtensions.includes(ext) && !(file.type && allowedMimes.includes(file.type))) {
    return { valid: false, error: `文件 "${file.name}" 不是支持的音频文件，已跳过。` };
  }
  if (file.size > maxSize) {
    return { valid: false, error: `文件 "${file.name}" 大小 ${formatFileSize(file.size)} 超过 100MB 限制。` };
  }
  return { valid: true };
};

const processFiles = async (files: FileList | File[]) => {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const validation = validateFile(file);
    if (!validation.valid) continue;
    const metadata = await parseAudioTags(file);
    uploadQueue.value.push({ file, metadata, status: 'pending', progress: 0 });
  }
};

const triggerFileInput = () => fileInputRef.value?.click();

const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) processFiles(target.files);
  setTimeout(() => { if (fileInputRef.value) fileInputRef.value.value = ''; }, 100);
};

const handleDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (event.dataTransfer?.files) processFiles(event.dataTransfer.files);
};

const removeFile = (index: number) => uploadQueue.value.splice(index, 1);

const uploadAll = async () => {
  isUploading.value = true;
  const pendingItems = uploadQueue.value.filter((item) => item.status !== 'success');

  for (const item of pendingItems) {
    item.status = 'uploading';
    item.progress = 0;
    const formData = new FormData();
    formData.append('title', item.metadata.title);
    formData.append('artist', item.metadata.artist);
    formData.append('album', item.metadata.album);
    formData.append('musicFile', item.file);

    try {
      const response = await new Promise<Response>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) item.progress = Math.round((e.loaded / e.total) * 100);
        });
        xhr.addEventListener('load', () => {
          if (xhr.status === 409) {
            resolve(new Response(xhr.responseText, { status: xhr.status }));
          } else if (xhr.status >= 200 && xhr.status < 300) {
            resolve(new Response(xhr.responseText, { status: xhr.status }));
          } else {
            reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText}`));
          }
        });
        xhr.addEventListener('error', () => reject(new Error('网络连接失败')));
        xhr.addEventListener('abort', () => reject(new Error('上传被中断')));
        xhr.timeout = 30000;
        xhr.addEventListener('timeout', () => reject(new Error('上传超时')));
        xhr.open('POST', '/api/music/upload');
        xhr.send(formData);
      });

      if (response.status === 409) {
        item.status = 'conflict';
        continue;
      }
      if (!response.ok) throw new Error(`上传失败: HTTP ${response.status}`);
      await response.json();
      item.status = 'success';
      item.progress = 100;
    } catch (error) {
      console.error(`文件 ${item.file.name} 上传失败:`, error);
      item.status = 'error';
      item.progress = 0;
    }
  }
  isUploading.value = false;
};

const getStatusText = (status: UploadStatus) => {
  const texts: Record<UploadStatus, string> = {
    pending: '等待上传',
    uploading: '正在上传...',
    success: '成功',
    error: '失败',
    conflict: '已存在',
  };
  return texts[status];
};
</script>

<style scoped>
.admin-upload {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.drop-zone-btn {
  background: none;
  border: none;
  padding: 0;
  width: 100%;
  cursor: pointer;
}

.drop-zone {
  border: 2px dashed rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  padding: 48px 24px;
  text-align: center;
  background: rgba(255, 255, 255, 0.03);
  transition: all 0.3s;
}

.drop-zone:hover, .drop-zone.is-dragover {
  border-color: #a0c4ff;
  background: rgba(160, 196, 255, 0.05);
}

.drop-content .icon {
  font-size: 40px;
  color: rgba(255, 255, 255, 0.3);
  margin-bottom: 12px;
}

.drop-content p {
  margin: 6px 0;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
}

.drop-content .sub-text { color: rgba(255, 255, 255, 0.4); font-size: 13px; }
.drop-content .file-info { color: rgba(255, 255, 255, 0.25); font-size: 12px; margin-top: 8px; }

.queue-list h3 {
  margin: 0 0 12px 0;
  color: rgba(255, 255, 255, 0.8);
  font-size: 15px;
}

ul { list-style: none; padding: 0; margin: 0 0 16px 0; }

.queue-item {
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  margin-bottom: 8px;
  background: rgba(255, 255, 255, 0.03);
}

.info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.info .filename { color: rgba(255, 255, 255, 0.7); font-size: 13px; flex: 1; min-width: 120px; }
.info .filesize { color: rgba(255, 255, 255, 0.4); font-size: 12px; }

.actions { display: flex; align-items: center; gap: 12px; margin-left: auto; }

.status { font-size: 13px; font-weight: 500; }
.status.pending { color: rgba(255, 255, 255, 0.4); }
.status.uploading { color: #e6a23c; }
.status.success { color: #67c23a; }
.status.error { color: #f56c6c; }
.status.conflict { color: #e6a23c; }

.progress-percent { font-size: 12px; color: rgba(255, 255, 255, 0.5); min-width: 35px; text-align: right; }

.remove-btn {
  background: none;
  border: none;
  color: #f56c6c;
  cursor: pointer;
  font-size: 13px;
  padding: 4px 8px;
  transition: 0.2s;
}
.remove-btn:hover { opacity: 0.8; }
.remove-btn:disabled { color: rgba(255, 255, 255, 0.2); cursor: not-allowed; }

.progress-bar-container {
  width: 100%;
  height: 3px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 2px;
  margin-top: 8px;
  overflow: hidden;
}

.progress-bar { height: 100%; background: linear-gradient(90deg, #ff9b9b, #ff6b6b); transition: width 0.3s; }

.upload-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #ff9b9b 0%, #ff6b6b 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}
.upload-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3); }
.upload-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
