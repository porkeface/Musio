# AI 音乐助手深度审计与改进计划

> 审计日期：2026-05-29
> 范围：AI Chat、AI DJ、AI Playlist Generation 三大子系统

---

## 一、现状概览

AI 音乐助手由三个子系统组成：

| 子系统 | 端点 | 模式 | 说明 |
|--------|------|------|------|
| AI Chat | `POST /api/ai/chat` | SSE 流式 | 对话式音乐助手 |
| AI DJ | `POST /api/ai/dj-commentary` | 非流式 | 歌曲切换时自动生成解说词 |
| AI Playlist | `POST /api/ai/generate-playlist` | 非流式 | 自然语言生成播放列表 |

技术栈：
- 前端：Vue 3 Composable (`useAiChat.ts`) + Drawer 组件 (`AiChatDrawer.vue`)
- 后端：Express + Vercel AI SDK (`streamText` / `generateText`)
- LLM：支持 Gemini / OpenAI / DeepSeek / Ollama / MiMo 五种 provider

---

## 二、产品体验问题

### 2.1 上下文断裂

**问题**：`sendMessage` 只传了 `currentSong`，后端 system prompt 支持 `playlist` 字段（`chatController.ts:121-123`），但前端从未发送。

**影响**：用户问"这些歌里哪首最适合跑步"，AI 不知道"这些歌"是哪些。

**修复**：`useAiChat.ts` 的 `sendMessage` 中，从 `songsStore` 获取当前播放列表并传入 context。

### 2.2 对话不持久

**问题**：`messages` 存在 composable 的 `ref()` 里（`useAiChat.ts:19`），刷新即丢。

**影响**：用户积累的口味偏好对话每次重来，体验断裂。

**修复**：使用 `localStorage` 或后端持久化存储对话历史。

### 2.3 Markdown 渲染太弱

**问题**：`renderMarkdown()` 只处理 `**粗体**`、`*斜体*`、`\n`（`AiChatDrawer.vue:150-156`）。AI 返回的列表、分类、emoji 分隔线以纯文本显示。

**影响**：信息层次不清晰，推荐内容可读性差。

**修复**：引入轻量 markdown 库（如 `marked`）或自行扩展渲染规则，支持标题、列表、分隔线、代码块。注意 XSS 防护（`v-html` 绑定）。

### 2.4 推荐结果无法播放（最大体验断层）

**问题**：AI 推荐了 7 首歌，用户不能点击直接播放。推荐结果只是文本，没有变成可交互的歌曲列表。

**影响**：推荐了却不能听，核心价值无法闭环。

**修复**：
- 后端返回结构化推荐数据（包含 fingerprint）
- 前端将推荐歌曲渲染为可点击列表
- 点击后调用播放器 API 直接播放

### 2.5 建议 prompt 固定且浅

**问题**：4 个 hardcoded 的 chip（`AiChatDrawer.vue:117-122`）不根据当前播放状态变化。

**影响**：正在听周杰伦时，应该出现"推荐类似风格的歌"而不是通用 prompt。

**修复**：根据 `currentSong` 动态生成建议 prompt 列表。

---

## 三、技术架构问题

### 3.1 曲库摘要每次全量查询

**问题**：`getLibrarySummary()` 每次 chat 请求都 `SELECT * FROM allmusics LEFT JOIN audio_features`（`chatController.ts:24-31`）。

**影响**：曲库 500 首歌时，system prompt 会变得巨大，既慢又费 token。

**修复方案**：
- 方案 A：缓存摘要（TTL 5 分钟），曲库变更时失效
- 方案 B：改为 Tool Calling 模式，AI 按需检索而非一次性注入

### 3.2 没有对话窗口管理

**问题**：所有历史消息一次性发给 LLM（`useAiChat.ts:55`）。

**影响**：20 轮对话后 token 数会爆，延迟增加，成本上升。

**修复**：实现滑动窗口（保留最近 N 轮）或摘要压缩（将早期对话压缩为摘要）。

### 3.3 无 AbortController

**问题**：`sendMessage` 没有取消机制（`useAiChat.ts:40-148`）。

**影响**：用户发新消息时，旧的流式请求还在跑，可能导致消息错乱。

**修复**：在 `useAiChat` 中维护一个 `AbortController`，发送新请求前 abort 上一个。

### 3.4 Playlist 生成未限流

**问题**：`generate-playlist` 端点没有挂 `llmRateLimiter`（`index.ts:99-100`），但 `chat` 和 `dj-commentary` 都有。

**影响**：安全漏洞，可被滥用消耗 LLM API 额度。

**修复**：在 `index.ts` 中将 `llmRateLimiter` 也应用到 `/api/ai/generate-playlist`。

### 3.5 SSE [DONE] 只 break 内层循环

**问题**：`useAiChat.ts:91` 的 `break` 只跳出 `for` 循环，外层 `while(true)` 要等 reader 返回 `done` 才停。

**影响**：功能上没错，但语义不清晰，且浪费一个 read cycle。

**修复**：使用 labeled break 或设置 flag 跳出外层循环。

### 3.6 DJ 评论与 Chat 重复代码

**问题**：`songsStore.fetchDjCommentary()`（store, line 240）和 `useAiChat.requestDjCommentary()`（composable, line 162）逻辑几乎相同。

**影响**：维护成本高，修改一处容易遗漏另一处。

**修复**：删除 composable 中的 `requestDjCommentary`，统一使用 store 中的实现。

### 3.7 PlaylistResult 类型不匹配

**问题**：composable 定义 `PlaylistResult.songs` 为 `Array<{title, artist, reason}>`（`useAiChat.ts:14`），但后端返回 `SongInfo[]` 即 `{fingerprint, title, artist, album}`，`reason` 字段永远不会被填充。

**影响**：类型误导，潜在运行时错误。

**修复**：对齐前后端类型定义。

---

## 四、AI/LLM 能力问题

### 4.1 System Prompt 设计太简单

**当前 prompt**（`chatController.ts:105-112`）：
```
你是 Musio 音乐播放器的 AI 助手。你可以帮助用户管理音乐库、推荐歌曲、讨论音乐。
曲库中的歌曲列表: ...
播放统计: ...
请用友好、专业的语气回答用户问题。
```

**问题**：没有人格、没有语气指导、没有输出格式约束。对比 DJ 的 prompt（有人格、有风格、有格式要求），chat 的 prompt 还停留在"能用"阶段。

**改进方向**：
- 定义人格特征（如"热爱音乐的朋友"而非"冰冷的助手"）
- 约束输出格式（结构化推荐 vs 自由对话）
- 注入音乐领域知识（风格定义、情绪分类标准）

### 4.2 缺少 Tool Calling 能力

**当前模式**：一次性把曲库列表塞进 prompt。

**问题**：曲库大时 token 爆炸，且 AI 只能基于摘要信息推荐，无法深入分析。

**改进方向**：让 AI 通过 tool calling 主动查询：
- `search_songs(query)` — 搜索曲库
- `get_song_details(fingerprint)` — 获取歌曲详情（含歌词、音频特征）
- `get_play_history(user)` — 获取播放历史偏好
- `create_playlist(songs)` — 直接在前端创建播放列表
- `play_song(fingerprint)` — 直接播放某首歌

### 4.3 缺少多轮推理

**当前**：用户说"帮我整理一个适合下雨天的歌单"，AI 只能基于曲库摘要猜测。

**改进**：有 tool calling 后，AI 可以：
1. 搜索曲库中 mood 为"忧郁/安静"的歌
2. 筛选 genre 为"民谣/爵士"的歌
3. 交叉推荐，给出更有依据的推荐

---

## 五、音乐领域问题

### 5.1 不理解播放行为模式

**当前**：`getPlayHistoryStats()` 只返回统计数据（`chatController.ts:49-80`）。

**缺失**：
- 用户偏好的时间段（白天听什么 vs 深夜听什么）
- 情绪趋势（最近是否在循环悲伤歌曲）
- 风格漂移（从流行转向民谣）

### 5.2 歌曲之间没有关联

**当前**：推荐基于 genre/mood 标签的机械匹配。

**缺失**：
- 协同过滤（喜欢 A 的人也喜欢 B）
- 音频特征相似度（BPM、调性、能量值）
- 歌词语义相似度

### 5.3 DJ 和 Chat 割裂

**问题**：DJ 在播歌时自动生成解说，但 Chat 里完全不知道 DJ 说了什么。

**影响**：用户在 Chat 里问"刚才 DJ 说了什么"，AI 无法回答。

**修复**：将 DJ commentary 存入共享状态，Chat 的 context 中包含最近的 DJ 解说。

### 5.4 缺少主动推荐触发

**当前**：完全是被动模式——用户问才回答。

**改进方向**：
- 打开 Chat 时根据当前播放状态自动推荐相关话题
- 检测到用户连续跳歌时主动询问"不喜欢这首吗？要我帮你换个风格？"
- 播放结束时推荐"接下来听什么"

---

## 六、修复优先级

| 优先级 | 改进项 | 工作量 | 理由 |
|--------|--------|--------|------|
| **P0** | 传递 playlist 上下文到 Chat | 小 | 一行代码修复，立即提升推荐质量 |
| **P0** | Playlist 生成端点加限流 | 小 | 安全漏洞 |
| **P1** | 推荐结果可点击播放 | 中 | 推荐了不能听 = 无用功 |
| **P1** | 曲库摘要缓存 | 小 | 性能优化，减少延迟 |
| **P1** | AbortController | 小 | 防止并发流冲突 |
| **P1** | 清理重复的 DJ commentary 代码 | 小 | 技术债 |
| **P2** | Markdown 渲染增强 | 小 | 影响信息展示质量 |
| **P2** | 动态建议 prompt | 小 | 提升引导体验 |
| **P2** | 对话持久化（localStorage） | 中 | 用户体验连续性 |
| **P2** | PlaylistResult 类型对齐 | 小 | 类型安全 |
| **P3** | Tool Calling 架构重构 | 大 | 长期方向，让 AI 真正"智能" |
| **P3** | System prompt 人格化 | 中 | 提升对话质量 |
| **P3** | 播放行为分析 | 大 | 个性化推荐的基础 |
| **P3** | DJ/Chat 上下文打通 | 小 | 体验连贯性 |
| **P3** | 主动推荐触发 | 大 | 从被动到主动 |

---

## 七、关键文件索引

| 文件 | 作用 | 行数 |
|------|------|------|
| `frontend/src/components/ai/AiChatDrawer.vue` | Chat 抽屉组件 | 505 |
| `frontend/src/composables/useAiChat.ts` | Chat 逻辑 composable | 223 |
| `frontend/src/components/ai/AiDjCard.vue` | DJ 解说卡片 | 128 |
| `frontend/src/store/songs.ts` | 歌曲 store（含 AI 状态） | 326 |
| `server/src/controllers/chatController.ts` | AI 控制器（Chat/DJ/Playlist） | 319 |
| `server/src/services/llmService.ts` | LLM 服务层 | 121 |
| `server/src/routes/aiRoutes.ts` | AI 路由注册 | ~40 |
| `server/src/index.ts` | 限流配置 | ~100 |
