# Musio - 个人音乐流媒体平台

一个现代化的全栈音乐流媒体应用，支持本地音乐播放、FM电台、播客收听等功能。

## 功能特性

### 核心功能
- **音乐播放** - 本地音乐文件上传与播放
- **播放列表** - 创建、管理个人播放列表
- **歌曲收藏** - 喜欢的歌曲收藏功能
- **最近播放** - 记录播放历史
- **每日推荐** - 基于听歌习惯的智能推荐

### FM 电台模块
- **沉浸场景** - 四大氛围场景（深夜雨声、午后咖啡馆、晨曦森林、沉静书房）
- **Lo-fi Radio** - 24/7 低保真音乐直播流（Radio Browser API）
- **播客精选** - 中文播客搜索与播放（iTunes Search API）

### 其他功能
- **歌曲搜索** - 全局搜索音乐
- **听歌报告** - 生成个人听歌统计
- **用户资料** - 个人资料管理
- **管理后台** - 音乐管理与用户管理

## 技术栈

### 前端 (Frontend)
- **框架**: Vue 3.5 + TypeScript
- **构建工具**: Vite 7
- **状态管理**: Pinia 3
- **路由**: Vue Router 4
- **样式**: 自定义 CSS（无UI框架）

### 后端 (Server)
- **运行时**: Node.js + TypeScript
- **Web框架**: Express 5
- **数据库**: SQLite (better-sqlite3)
- **文件上传**: Multer

## 项目结构

```
Musio/
├── frontend/                    # 前端项目
│   ├── src/
│   │   ├── components/         # 组件
│   │   │   ├── fm/            # FM模块组件
│   │   │   │   ├── FMScene.vue    # 沉浸场景
│   │   │   │   ├── FMLofi.vue     # Lo-fi电台
│   │   │   │   └── FMPodcast.vue  # 播客精选
│   │   │   ├── AudioControlsComponent.vue  # 播放器控制
│   │   │   ├── SongCarousel.vue  # 歌曲轮播
│   │   │   ├── Search.vue        # 搜索组件
│   │   │   └── ...
│   │   ├── pages/              # 页面
│   │   │   ├── FM.vue           # FM电台页面
│   │   │   ├── Songs.vue        # 音乐库
│   │   │   ├── Playlists.vue    # 播放列表
│   │   │   ├── Liked.vue        # 收藏歌曲
│   │   │   └── ...
│   │   ├── store/              # Pinia状态
│   │   │   ├── songs.ts         # 歌曲状态
│   │   │   └── songlists.ts     # 播放列表状态
│   │   ├── router/             # 路由配置
│   │   ├── types/              # TypeScript类型
│   │   └── utils/              # 工具函数
│   └── package.json
│
├── server/                     # 后端项目
│   ├── src/
│   │   ├── controllers/        # 控制器
│   │   │   ├── musicController.ts
│   │   │   └── songlistController.ts
│   │   ├── models/             # 数据模型
│   │   │   ├── musio.ts
│   │   │   ├── allmusics.ts
│   │   │   └── songlists.ts
│   │   ├── routes/             # 路由
│   │   │   ├── musicRoutes.ts
│   │   │   └── songlistRoutes.ts
│   │   └── index.ts            # 入口文件
│   ├── database/               # SQLite数据库
│   └── package.json
│
└── docs/                       # 项目文档
```

## 快速启动

### 1. 启动后端

```bash
cd server
npm install
npm run dev
```

后端运行在 `http://localhost:3000`

### 2. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端运行在 `http://localhost:5173`

## API 接口

### 音乐相关
- `GET /api/music/list` - 获取音乐列表
- `GET /api/music/likes` - 获取收藏列表
- `POST /api/music/like` - 收藏/取消收藏
- `POST /api/music/upload` - 上传音乐文件

### 播放列表
- `GET /api/songlists` - 获取播放列表
- `POST /api/songlists` - 创建播放列表
- `PUT /api/songlists/:id` - 更新播放列表
- `DELETE /api/songlists/:id` - 删除播放列表

## 外部 API

- **Radio Browser API** - 免费电台数据 (`https://de1.api.radio-browser.info`)
- **iTunes Search API** - 播客搜索 (`https://itunes.apple.com/search`)
- **RSS2JSON** - RSS解析 (`https://api.rss2json.com`)

## 开发说明

### 添加新功能
1. 在 `components/` 创建组件
2. 在 `pages/` 创建页面（如需要）
3. 在 `router/index.ts` 添加路由
4. 在 `store/` 添加状态管理（如需要）

### FM模块开发
- `FMScene.vue` - 沉浸场景组件
- `FMLofi.vue` - Lo-fi电台（使用Radio Browser API）
- `FMPodcast.vue` - 播客（使用iTunes API）

## 常见问题

详细问题排查请参考：[troubleshooting.md](./troubleshooting.md)

## License

Private - 仅用于个人项目
