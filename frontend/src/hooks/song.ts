// 歌曲类型定义
export interface Song {
  id: number
  name: string
  artist: string
  album?: string
  duration?: number
  file_path: string
  create_time: string
}

// 上传表单数据类型
export interface UploadForm {
  name: string
  artist: string
  album: string
  duration: string
  file: File | null
}

// API响应类型
export interface ApiResponse<T = any> {
  message?: string
  error?: string
  data?: T
}