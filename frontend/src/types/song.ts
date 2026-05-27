// 核心歌曲模型接口 (对应数据库 allmusics 表结构)
export interface Song {
  id: number;
  title: string;
  artist: string;
  album: string | null;
  filename: string;
  url: string;
  size: number | null;
  format: string | null;
  fingerprint: string;
  created_at: string;
  is_liked?: number;      // 用户是否喜欢
  is_favorited?: number;  // 用户是否收藏
}

// 歌单模型接口
export interface Songlist {
  id: string; // 歌单唯一 ID
  name: string; // 歌单名称
  to: string; // 路由跳转地址
  song_count?: number; // 歌曲数量
}

// 管理后台使用的上传项状态
export type UploadStatus = 'pending' | 'uploading' | 'success' | 'error' | 'conflict';

// 管理后台文件列表项
export interface AdminFileItem {
  file: File;
  status: UploadStatus;
  progress: number;
  metadata: {
    title: string;
    artist: string;
    album: string;
  };
}

// API 通用响应接口
export interface ApiResponse<T = any> {
  message?: string;
  error?: string;
  data?: T;
}
