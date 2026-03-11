<template>
  <div class="music-admin-container">
    <h2>🎵 音乐文件管理界面</h2>

    <form @submit.prevent="submitMusic" class="upload-form">
      <div class="form-group">
        <label for="title">歌曲名称 (Title):</label>
        <input id="title" v-model="musicData.title" type="text" placeholder="例如：夜曲" required />
      </div>

      <div class="form-group">
        <label for="artist">歌手 (Artist):</label>
        <input id="artist" v-model="musicData.artist" type="text" placeholder="例如：周杰伦" required />
      </div>

      <div class="form-group">
        <label for="album">专辑 (Album):</label>
        <input id="album" v-model="musicData.album" type="text" placeholder="可选填" />
      </div>

      <div class="form-group">
        <label for="file">上传音乐文件:</label>
        <input id="file" type="file" accept="audio/*" @change="handleFileChange" required />
      </div>

      <button type="submit" :disabled="isUploading" class="submit-btn">
        {{ isUploading ? '正在上传及保存...' : '确认上传' }}
      </button>
    </form>

    <div v-if="uploadStatus" :class="['status-message', uploadStatus.type]">
      {{ uploadStatus.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';

// 1. 定义 TypeScript 接口，规范音乐数据结构
interface MusicForm {
  title: string;
  artist: string;
  album: string;
  file: File | null;
}

// 2. 使用 reactive 管理表单的文本和文件数据
const musicData = reactive<MusicForm>({
  title: '',
  artist: '',
  album: '',
  file: null
});

// UI 状态管理
const isUploading = ref(false);
const uploadStatus = ref<{ type: 'success' | 'error'; message: string } | null>(null);

// 3. 处理文件选择事件
const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    musicData.file = target.files[0];
  }
};

// 4. 提交表单核心逻辑
const submitMusic = async () => {
  if (!musicData.file) {
    uploadStatus.value = { type: 'error', message: '请先选择一个音乐文件！' };
    return;
  }

  isUploading.value = true;
  uploadStatus.value = null;

  // 使用 FormData 打包文本数据和二进制文件
  const formData = new FormData();
  formData.append('title', musicData.title);
  formData.append('artist', musicData.artist);
  formData.append('album', musicData.album);
  formData.append('musicFile', musicData.file); // 将文件对象附加到表单中

  try {
    // 替换为你的真实后端 API 地址
    const response = await fetch('/api/admin/music/upload', {
      method: 'POST',
      body: formData, 
      // 💡 注意：使用 FormData 时，千万不要手动设置 'Content-Type': 'multipart/form-data'
      // 浏览器会自动识别并设置正确的 boundary 参数
    });

    if (!response.ok) {
      throw new Error('网络响应错误');
    }

    const result = await response.json();
    uploadStatus.value = { type: 'success', message: '🎉 音乐上传并入库成功！' };
    
    // 成功后清空表单
    resetForm();

  } catch (error) {
    console.error('上传出错:', error);
    uploadStatus.value = { type: 'error', message: '❌ 上传失败，请检查网络或后端服务。' };
  } finally {
    isUploading.value = false;
  }
};

// 5. 重置表单的辅助函数
const resetForm = () => {
  musicData.title = '';
  musicData.artist = '';
  musicData.album = '';
  musicData.file = null;
  
  // 对于 <input type="file">，不能直接通过 v-model 清空，需要操作 DOM 或使用 ref
  const fileInput = document.getElementById('file') as HTMLInputElement;
  if (fileInput) {
    fileInput.value = '';
  }
};
</script>

<style scoped>
/* 简单的样式美化，你可以根据你的项目风格 (如 Tailwind, Element Plus) 自行替换 */
.music-admin-container {
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
  border: 1px solid #eee;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.05);
}

.form-group {
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
}

label {
  margin-bottom: 5px;
  font-weight: bold;
}

input[type="text"] {
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
}

.submit-btn {
  width: 100%;
  padding: 10px;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
}

.submit-btn:disabled {
  background-color: #9e9e9e;
  cursor: not-allowed;
}

.status-message {
  margin-top: 15px;
  padding: 10px;
  border-radius: 4px;
  text-align: center;
}

.status-message.success { background-color: #d4edda; color: #155724; }
.status-message.error { background-color: #f8d7da; color: #721c24; }
</style>