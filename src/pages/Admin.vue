<template>
  <div class="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
    <div class="container mx-auto p-6">
      <!-- 标题 -->
      <div class="mb-8">
        <h1 class="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-blue-600">
          🎵 音乐管理后台
        </h1>
        <p class="text-gray-600 mt-2">上传和管理你的音乐收藏</p>
      </div>

      <!-- 上传卡片 -->
      <div class="bg-white rounded-2xl shadow-xl p-6 mb-8">
        <h2 class="text-2xl font-semibold mb-6 flex items-center gap-2">
          <span class="w-1 h-6 bg-gradient-to-b from-purple-600 to-blue-600 rounded-full"></span>
          上传新歌曲
        </h2>

        <form @submit.prevent="handleUpload" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">歌曲名 *</label>
              <input 
                v-model="form.name" 
                type="text" 
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="例如：稻香"
              >
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">歌手 *</label>
              <input 
                v-model="form.artist" 
                type="text" 
                required
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="例如：周杰伦"
              >
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">专辑</label>
              <input 
                v-model="form.album" 
                type="text"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="例如：魔杰座"
              >
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">时长（秒）</label>
              <input 
                v-model="form.duration" 
                type="number"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="240"
              >
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">MP3 文件 *</label>
            <div class="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-purple-500 transition-colors">
              <input 
                ref="fileInput"
                type="file" 
                accept=".mp3" 
                @change="handleFileChange"
                class="hidden"
              >
              <button 
                type="button"
                @click="triggerFileInput"
                class="text-purple-600 hover:text-purple-700"
              >
                <span v-if="!form.file">📁 点击选择 MP3 文件</span>
                <span v-else class="text-green-600">✅ 已选择: {{ form.file.name }}</span>
              </button>
            </div>
          </div>

          <div class="flex justify-end">
            <button 
              type="submit"
              :disabled="uploading"
              class="px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              <span v-if="uploading" class="animate-spin">⏳</span>
              {{ uploading ? '上传中...' : '✨ 上传歌曲' }}
            </button>
          </div>

          <div v-if="message" :class="['p-4 rounded-lg', messageType === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700']">
            {{ message }}
          </div>
        </form>
      </div>

      <!-- 歌曲列表 -->
      <div class="bg-white rounded-2xl shadow-xl p-6">
        <h2 class="text-2xl font-semibold mb-6 flex items-center gap-2">
          <span class="w-1 h-6 bg-gradient-to-b from-purple-600 to-blue-600 rounded-full"></span>
          音乐列表
        </h2>

        <!-- 加载状态 -->
        <div v-if="loading" class="text-center py-12">
          <div class="inline-block animate-spin text-3xl mb-4">⏳</div>
          <p class="text-gray-500">加载中...</p>
        </div>

        <!-- 空状态 -->
        <div v-else-if="songs.length === 0" class="text-center py-12 text-gray-500">
          <div class="text-6xl mb-4">🎵</div>
          <p>还没有歌曲，去上传一首吧！</p>
        </div>

        <!-- 歌曲列表 -->
        <div v-else class="space-y-4">
          <div 
            v-for="song in songs" 
            :key="song.id"
            class="group bg-gray-50 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div class="flex items-center gap-4">
              <!-- 封面占位 -->
              <div class="w-12 h-12 bg-gradient-to-br from-purple-400 to-blue-400 rounded-lg flex items-center justify-center text-white text-2xl">
                🎵
              </div>

              <!-- 歌曲信息 -->
              <div class="flex-1">
                <div class="flex items-center gap-2">
                  <h3 class="font-semibold text-lg">{{ song.name }}</h3>
                  <span class="text-sm text-gray-500">- {{ song.artist }}</span>
                  <span v-if="song.album" class="text-xs bg-gray-200 px-2 py-1 rounded-full">
                    {{ song.album }}
                  </span>
                </div>
                <div class="text-sm text-gray-500">
                  上传于: {{ formatDate(song.create_time) }}
                  <span v-if="song.duration" class="ml-2">⏱️ {{ formatDuration(song.duration) }}</span>
                </div>
              </div>

              <!-- 播放器 -->
              <audio 
                :src="`http://localhost:3000${song.file_path}`" 
                controls 
                class="w-64 h-10"
              ></audio>

              <!-- 删除按钮 -->
              <button 
                @click="deleteSong(song.id)"
                class="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                title="删除"
              >
                🗑️
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" name="Admin">
import { ref, reactive, onMounted } from 'vue'
import axios from 'axios'
import type { Song, UploadForm } from '../hooks/song'

// ============ 类型定义 ============
const API_BASE = 'http://localhost:3000'

// ============ 响应式数据 ============
const form = reactive<UploadForm>({
  name: '',
  artist: '',
  album: '',
  duration: '',
  file: null
})

const songs = ref<Song[]>([])
const loading = ref<boolean>(false)
const uploading = ref<boolean>(false)
const message = ref<string>('')
const messageType = ref<'success' | 'error'>('success')
const fileInput = ref<HTMLInputElement | null>(null)

// ============ 方法 ============
// 加载歌曲列表
const loadSongs = async (): Promise<void> => {
  loading.value = true
  try {
    const res = await axios.get<Song[]>(`${API_BASE}/api/songs`)
    songs.value = res.data
  } catch (error) {
    if (error instanceof Error) {
      showMessage('加载失败：' + error.message, 'error')
    }
  } finally {
    loading.value = false
  }
}

// 触发文件选择
const triggerFileInput = (): void => {
  fileInput.value?.click()
}

// 处理文件选择
const handleFileChange = (e: Event): void => {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    form.file = file
  }
}

// 处理上传
const handleUpload = async (): Promise<void> => {
  if (!form.file) {
    showMessage('请选择MP3文件', 'error')
    return
  }

  uploading.value = true
  const formData = new FormData()
  formData.append('name', form.name)
  formData.append('artist', form.artist)
  formData.append('album', form.album)
  formData.append('duration', form.duration)
  formData.append('music', form.file)

  try {
    await axios.post(`${API_BASE}/api/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    
    showMessage('上传成功！', 'success')
    // 重置表单
    form.name = ''
    form.artist = ''
    form.album = ''
    form.duration = ''
    form.file = null
    if (fileInput.value) {
      fileInput.value.value = ''
    }
    await loadSongs()
  } catch (error) {
    if (error instanceof Error) {
      showMessage('上传失败：' + error.message, 'error')
    }
  } finally {
    uploading.value = false
  }
}

// 删除歌曲
const deleteSong = async (id: number): Promise<void> => {
  if (!confirm('确定要删除这首歌吗？')) return
  
  try {
    await axios.delete(`${API_BASE}/api/songs/${id}`)
    showMessage('删除成功', 'success')
    await loadSongs()
  } catch (error) {
    if (error instanceof Error) {
      showMessage('删除失败：' + error.message, 'error')
    }
  }
}

// 显示消息
const showMessage = (msg: string, type: 'success' | 'error'): void => {
  message.value = msg
  messageType.value = type
  setTimeout(() => {
    message.value = ''
  }, 3000)
}

// 格式化日期
const formatDate = (dateStr: string): string => {
  if (!dateStr) return '未知'
  const date = new Date(dateStr)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// 格式化时长
const formatDuration = (seconds: number): string => {
  if (!seconds) return ''
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

// ============ 生命周期 ============
onMounted(() => {
  loadSongs()
})
</script>