# Musio 全面审查报告

> 审查日期：2026-05-27
> 审查范围：前端 (Vue 3 + TypeScript + Vite) + 后端 (Express 5 + better-sqlite3)

---

## 项目概况

Musio 是一个个人音乐播放器 Web 应用，采用前后端分离架构：

- **前端**：Vue 3.5 (Composition API) + Pinia 3 + Vue Router 4.5 + Vite 7
- **后端**：Express 5 + better-sqlite3 + Multer
- **数据库**：SQLite (WAL 模式)
- **设计语言**：毛玻璃风格 (Glassmorphism)，深色主题为主，支持深色/浅色/自动切换

### 页面结构

| 路由 | 文件 | 功能 |
|------|------|------|
| `/` | `Dashboard.vue` | 首页：歌曲轮播 + 每日推荐 |
| `/songs` | `Songs.vue` | 全部歌曲库 |
| `/liked` | `Liked.vue` | 喜欢的歌曲 |
| `/playlists` | `Playlists.vue` | 歌单列表 |
| `/playlists/:id` | `PlaylistDetail.vue` | 歌单详情 |
| `/search` | `Search.vue` | 搜索结果 |
| `/download` | `Download.vue` | 下载页面 |
| `/admin` | `Admin.vue` | 管理后台 |
| `/profile` | `Profile.vue` | 用户资料 |
| `/fm` | `FM.vue` | FM 电台（场景/Lo-fi/播客） |

### 数据库表

| 表名 | 用途 | 主键 |
|------|------|------|
| `allmusics` | 歌曲元数据 | `fingerprint` (TEXT) |
| `user_likes` | 用户点赞 | `(user_id, song_fp)` |
| `user_favorites` | 用户收藏 | `(user_id, song_fp)` |
| `songlists` | 歌单 | `id` (TEXT) |
| `playlist_songs` | 歌单歌曲关联 | `(playlist_id, song_fp)` |
| `play_history` | 播放历史 | `id` (AUTOINCREMENT) |

---

## 一、现有问题 (Issues)

### 前端问题

| 严重度 | 问题 | 位置 |
|--------|------|------|
| 低 | `watch` 未使用但导入 | `DailyRecommend.vue:35` |
| 低 | `watchEffect` 未使用但导入 | `SongCarousel.vue:59` |
| 低 | `Sakura.vue` 死代码（从未被任何组件引用） | `src/components/Sakura.vue` |
| 低 | `admin.css` 死文件（Tailwind 未安装，该文件从未导入） | `src/css/admin.css` |
| 低 | `alert()` 代替 UI 通知 | `Download.vue:60`, `PlayerDetail.vue:131` |
| 中 | 30+ 图标按钮缺少 `aria-label`，可访问性差 | 全局多处 |
| 中 | `UserStatus.vue` 整个组件是静态 mockup，无真实数据 | `src/components/UserStatus.vue` |
| 中 | `Playlists.vue` 导入按钮无功能（无后端支持） | `src/pages/Playlists.vue:12` |

### 后端问题

| 严重度 | 问题 | 位置 |
|--------|------|------|
| **严重** | SQL 注入漏洞 — 正则过滤可被 CTE/多语句绕过 | `adminController.ts:90-127` |
| **严重** | 零认证 — 所有 API（包括 admin）完全公开，无任何鉴权 | 全局 |
| 高 | `objects` 列无实际用途 — 所有表都有但从未用于排序 | 所有表定义 |
| 中 | 无外键约束 — `song_fp` 引用未在数据库层面强制 | 数据库 schema |
| 中 | `play_history` 的 `UNIQUE(user_id, song_fp)` 阻止记录真实播放历史 | `playHistory.ts` |
| 中 | `executeQuery` 无行数限制 — 大结果集在内存中全量加载后才截断 | `adminController.ts:117` |
|          |                                                              |                             |
| 低 | 文件类型验证仅检查扩展名/MIME，未校验 magic bytes | `musicRoutes.ts:28-54` |
| 低 | 开发模式下错误信息泄露实现细节 | `index.ts:101-103` |

---

## 二、代码质量问题

### 死代码清单

| 文件 | 类型 | 说明 |
|------|------|------|
| `src/components/Sakura.vue` | 组件 | 108 行樱花动画，从未被引用 |
| `src/css/admin.css` | 样式 | Tailwind 指令文件，但 Tailwind 未安装且文件未导入 |
| `DailyRecommend.vue:35` | 导入 | `watch` 从未使用 |
| `SongCarousel.vue:59` | 导入 | `watchEffect` 从未使用 |
| 所有表的 `objects` 列 | 数据库 | 从未用于排序，是死代码 |

### Console 语句统计

共 21 处 `console.error` / `console.warn`，分布在：

- `src/store/songs.ts` — 2 处
- `src/store/songlists.ts` — 7 处
- `src/components/admin/` — 6 处
- `src/components/ListeningReport.vue` — 1 处
- `src/components/fm/` — 2 处
- `src/utils/lyrics.ts` — 2 处
- `src/pages/Download.vue` — 1 处

### 可访问性缺失

30+ 个图标按钮缺少 `aria-label`，涉及组件：
- `App.vue` — 搜索、主题切换
- `AudioControlsComponent.vue` — 播放控制、音量、队列
- `PlayerDetail.vue` — 关闭、卡拉OK、分享、下载、队列
- `PlayQueue.vue` — 关闭、移动、删除
- `KeyboardHelp.vue` — 关闭
- `SongCarousel.vue` — 翻页
- `DailyRecommend.vue` — 刷新
- `AdminSongs.vue` / `AdminDatabase.vue` — 操作按钮
- `PlaylistDetail.vue` — 返回、删除

### alert() 调用

| 文件 | 行号 | 用途 |
|------|------|------|
| `Download.vue` | 60 | 下载失败提示 |
| `PlayerDetail.vue` | 131 | 复制成功提示 |

应替换为轻量级 Toast 通知组件。

---

## 三、改善建议

### 架构层面

1. **API 服务层** — 目前每个 store 直接 `fetch()`，建议抽取 `src/services/api.ts` 统一管理请求、错误处理和认证
2. **Toast 通知系统** — 替换所有 `alert()` 为轻量 toast 组件（可自己实现，30 行代码即可）
3. **错误边界** — 添加全局错误处理 composable，统一前端错误上报
4. **Playlists 导入功能** — 补全实现或移除按钮避免用户困惑

### 代码质量

5. 清理死代码（`Sakura.vue`、`admin.css`、未使用的 imports、`objects` 列）
6. 为所有图标按钮添加 `aria-label` 提升可访问性
7. `UserStatus.vue` 接入真实数据或明确标记为 demo/mockup

### 后端安全

8. Admin 路由加 API Key 或简单密码认证中间件
9. `executeQuery` 改用白名单（仅允许 `SELECT`、`PRAGMA table_info`）替代正则黑名单
10. 添加 `PRAGMA foreign_keys = ON` 启用外键约束
11. `executeQuery` 在 SQL 层面加 `LIMIT 500` 而非应用层截断
12. 添加 `express-rate-limit` 限制上传和搜索频率

---

## 四、创意功能提案

### S 级 — 异想天开

| 功能 | 描述 | 技术方案 |
|------|------|----------|
| **音乐情绪引擎** | 根据音频特征（BPM、调性、能量值）自动分类歌曲情绪，生成"心情地图"可视化 | Web Audio API `AnalyserNode` + `music-metadata` 提取 BPM/调性 |
| **声纹社交** | 生成每首歌的"声纹艺术"（频谱图变体），可分享为图片卡片 | Canvas 绘制频谱 + `html2canvas` 导出 |
| **AI DJ 电台** | AI 根据当前播放列表生成 DJ 串词，模拟电台主持人 | LLM API 调用 + Web Speech API 合成语音 |
| **时间旅行播放器** | 根据 `play_history` 生成"你的一年前今天在听什么"，时光胶囊式回顾 | 数据库时间查询 + 粒子动画转场 |

### A 级 — 创意但可行

| 功能 | 描述 | 技术方案 |
|------|------|----------|
| **音频可视化器** | 全屏模式下的实时频谱/波形/粒子可视化 | `<audio>` → `MediaElementSource` → `AnalyserNode` → Canvas/WebGL |
|                    |                                                |                                                              |
| **睡眠定时器** | 设定时间后渐弱音量并暂停播放 | `setTimeout` + 音量线性衰减动画 |
| **歌曲心跳图** | 每首歌的播放次数生成类似 GitHub 贡献图的热力图 | `play_history` 数据 + CSS Grid 热力图 |
| **桌面歌词悬浮窗** | 独立小窗口显示当前歌词，可拖拽置顶 | `documentPictureInPicture` API (Chrome 116+) 或 `window.open` + `BroadcastChannel` |
|                    |                                                |                                                              |

### B 级 — 实用增强

| 功能 | 描述 | 技术方案 |
|------|------|----------|
| **智能推荐算法** | 基于播放历史的加权推荐（同艺术家/同专辑/相似 BPM） | 播放频率 + 最近播放时间衰减 + 余弦相似度 |
|                    |                                                        |                                           |
| **音频淡入淡出** | 切歌时交叉淡入淡出，不突兀 | 双 `<audio>` 元素 + `GainNode` 交叉动画 |
| **快捷分享卡片** | 生成带二维码的歌曲分享卡片 | Canvas 绘制 + QR code 生成库 |
| **播放统计仪表盘** | 更丰富的统计：时段分布、连续播放天数、最爱艺术家趋势图 | `play_history` 聚合 + Chart.js 或 ECharts |
| **批量操作** | 歌曲列表多选后批量添加到歌单/批量下载/批量删除 | Checkbox 选择 + 批量 API |

### C 级 — 小而美

| 功能 | 描述 | 技术方案 |
|------|------|----------|
|                      |                                      |                                   |
|                      |                                      |                                   |
| **空格预览** | 歌曲列表 hover 按空格键预览 15 秒 | `<audio>` 短片段播放 + 进度条动画 |
| **歌词打字机效果** | 当前歌词行逐字显示动画 | CSS `steps()` + `ch` 单位宽度动画 |
| **收藏夹封面马赛克** | 喜欢的歌曲封面拼成马赛克作为页面背景 | Canvas 拼图 + 模糊滤镜 |

---

## 五、推荐实施优先级

### 立即可做（低成本高收益）

1. 清理死代码（`Sakura.vue`、`admin.css`、未使用 imports）
2. 添加 `aria-label` 到图标按钮
3. 替换 `alert()` 为 toast 通知
4. 移除或补全 `Playlists.vue` 导入按钮

### 短期（1-2 天）

5. 音频可视化器 — 视觉冲击最大
6. 睡眠定时器 — 实用且简单
7. Admin API Key 认证

### 中期（3-5 天）

8. 歌词海报生成
9. 智能推荐算法
10. 播放统计增强

### 长期（探索性）

11. AI DJ 电台
12. 音乐情绪引擎
13. 桌面歌词悬浮窗
