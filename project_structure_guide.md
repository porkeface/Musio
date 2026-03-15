# 🎵 音乐网站项目目录结构指南

本文件详细说明了本项目（前端 Vue 3 + 后端 Node.js/Express）的目录结构及其用途，方便你在开发时快速找到对应的文件。

---

## 📂 根目录 (Musio/)
项目的大本营，包含前端和后端两个独立的项目。

- `frontend/`：Vue 3 前端项目。
- `server/`：Node.js 后端项目。
- `README.md`：项目总体启动说明。
- `troubleshooting.md`：记录开发过程中遇到的问题及解决方案。
- `project_config_guide.md`：详细解释各类配置文件（tsconfig, vite 等）的作用。

---

## 📂 前端项目 (frontend/)
基于 Vue 3 + Vite + TypeScript 的前端代码。

### `src/` (核心代码库)
- **`assets/`**：存放**静态资源**（图片、字体等）。这些文件会被 Vite 处理并打包。
- **`components/`**：存放**公共组件**。
  - 比如：`AudioControlsComponent.vue`（全局播放器）、`Sakura.vue`（樱花特效）。
  - **原则**：被多个页面复用的 UI 小模块放在这里。
- **`pages/`**（或 `views/`）：存放**页面组件**。
  - 比如：`AllSong.vue`（所有歌曲页）、`Admin.vue`（管理后台）。
  - **原则**：对应路由地址的“大页面”放在这里。
- **`store/`**：存放 **Pinia 状态管理**。
  - `songs.ts`：管理全局**播放状态**（当前歌曲、播放/暂停）和**歌曲列表**。
  - `songlists.ts`：管理用户的**自定义歌单**（创建、删除、分类）。
- **`types/`**：存放 **TypeScript 类型定义**。
  - 比如：`song.ts`。专门定义数据的“规矩”（接口 Interface），不写逻辑代码。
- **`hooks/`**：存放 **组合式函数 (Composables)**。
  - **原则**：存放带有 Vue 响应式逻辑（ref, computed）的复用代码。
- **`utils/`**：存放 **工具函数**。
  - 比如：`emitter.ts`（事件总线 - **旧方案，现已由 Pinia 替代**）。
  - **原则**：存放纯逻辑函数，不涉及 Vue 响应式系统的 JavaScript 小工具。
- **`router/`**：存放 **Vue Router 路由配置**。定义哪个 URL 对应哪个页面。
- **`css/`**：存放全局样式文件（CSS/SCSS）。

### `public/`
存放不需要打包的原始文件。通过根路径 `/` 即可访问。

---

## 📂 后端项目 (server/)
基于 Node.js + Express + SQLite 的后端代码。

- **`uploads/`**：存放**用户上传的文件**。
  - `music/`：专门存放上传的 .mp3 音乐文件。
- **`database/`**：存放 **SQLite 数据库文件**。
  - `musio.db`：真实的数据库文件，存储所有歌曲信息。
- **`server.ts`**：**后端入口文件**。
  - 负责：启动服务器、定义接口路由（Upload, List）、文件指纹计算、数据库写入。
- **`musio.ts`**：**数据库初始化文件**。
  - 负责：连接 SQLite、创建数据表（Table）、设置唯一索引（Unique）。
- **`package.json`**：后端依赖管理和启动脚本（npm run dev）。

---

## 💡 开发建议（避坑指南）

1.  **想定义数据的形状？** 去 `frontend/src/types/`。
2.  **想修改网页界面？** 去 `frontend/src/pages/` 或 `components/`。
3.  **想改接口逻辑？** 去 `server/server.ts`。
4.  **想增加数据库字段？** 去 `server/src/models/musio.ts` 和相关模型文件修改建表语句。
5.  **跨组件传数据？** 优先考虑 `frontend/src/store/`。

---
*最后更新日期：2026-03-14*
