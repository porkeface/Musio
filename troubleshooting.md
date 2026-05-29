# 项目常见问题及解决方案手册

本文档记录了在本项目开发过程中遇到的主要技术问题及其解决方案，旨在为后续开发和维护提供参考。

---

## 1. 后端导入爆红 (Import Path Error)

### 问题描述
在 `server/src/index.ts` 或 `server/src/models/musio.ts` 中，第三方库（如 `express`, `better-sqlite3`）的 `import` 语句出现红色波浪线报错。

### 核心原因
1. **配置冲突**：根目录和 `server` 目录各自有一套 `package.json` 和 `tsconfig.json`，且依赖版本不一致。
2. **TS 配置限制**：`server/tsconfig.json` 中设置了 `"types": []`，显式禁止了类型自动加载。
3. **缺少 esModuleInterop**：部分 CommonJS 模块无法作为默认导入被识别。

### 解决方案
- **统一管理**：删除 `server` 目录下的冗余配置文件，将所有后端依赖合并到根目录 [package.json](package.json)。
- **更新 TS 配置**：在根目录 [tsconfig.json](tsconfig.json) 中开启 `esModuleInterop: true` 和 `allowSyntheticDefaultImports: true`。
- **清理缓存**：删除 `server/node_modules` 并重新执行 `npm install`。

---

## 2. 音乐文件上传失败 (Failed to fetch)

### 问题描述
前端 Admin 页面上传音乐时报错：`TypeError: Failed to fetch` 或 `Not allowed to load local resource`。

### 核心原因
1. **接口地址错误**：前端直接使用了本地磁盘路径（如 `D:/...`）作为 `fetch` 的 URL。浏览器出于安全考虑，禁止网页直接访问本地文件系统。
2. **CORS 跨域限制**：前端 (Port 5173/8080) 请求后端 (Port 3000) 时未正确处理跨域。

### 解决方案
- **修正 API 路径**：在 [Admin.vue](frontend/src/pages/Admin.vue) 中，将 `fetch` 地址修改为后端服务的网络地址：`http://localhost:5000/api/admin/music/upload`。
- **开启后端托管**：在 [server.ts](server/server.ts) 中添加 `express.static` 中间件，托管 `uploads` 目录。
- **完善 CORS**：后端引入 `cors` 中间件并正确配置。

---

## 3. 前端别名解析失败 (@/ 路径爆红)

### 问题描述
在 Vue 组件中，使用 `@/store/songs` 形式的路径导入时，`@` 符号下方出现红线报错，尽管程序能正常运行。

### 核心原因
- **IDE 识别延迟**：Vite 虽配置了别名，但 TypeScript 的全局配置文件中没有对应的路径映射，导致 IDE 无法静态解析。

### 解决方案
- **配置 TypeScript 路径映射**：
  在 [tsconfig.json](tsconfig.json) 中添加 `paths` 配置：
  ```json
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["frontend/src/*"]
    }
  }
  ```
- **同步前端配置**：在 [frontend/tsconfig.app.json](frontend/src/tsconfig.app.json) 中同样确保 `baseUrl` 和 `paths` 正确。

---

## 4. 前后端启动说明

### 后端 (Server)
- **目录**：`server` 目录
- **命令**：`npm run dev`
- **说明**：自动监听 3000 端口，支持热更新。

### 前端 (Frontend)
- **目录**：`frontend` 目录
- **命令**：`npm run dev`
- **说明**：启动 Vite 开发服务器，通常监听 8080 端口。

### 根目录快捷命令
- **`npm run dev:server`**：在根目录下快速启动后端。
- **`npm run dev:frontend`**：在根目录下快速启动前端。
- **`npm run install:all`**：一次性安装根目录、前端和后端的所有依赖。

---

## 5. Vue 组件宏报错 (defineProps/defineEmits)

### 问题描述
在 `.vue` 组件的 `<script setup>` 中，使用 `defineProps` 或 `defineEmits` 时 IDE 报红或编译警告。

### 核心原因
- **宏导入错误**：在 `<script setup>` 中，`defineProps` 和 `defineEmits` 是全局编译器宏，不需要通过 `import { ... } from 'vue'` 导入。手动导入会导致编译器冲突。

### 解决方案
- **移除导入**：直接在代码中使用这些宏即可，不要在 `import` 语句中包含它们。
  ```typescript
  // 错误写法
  import { defineProps } from 'vue'; 
  
  // 正确写法
  // 无需导入，直接使用
  const props = defineProps<{ ... }>();
  ```

---

## 6. Vue 组件命名与路径规范

### 问题描述
- **命名冲突**：多个组件使用相同的 `name` 属性，导致路由或开发工具解析异常。
- **路径不一致**：在同一个文件中，`<script>` 使用相对路径（`./`）而 `<style>` 使用别名路径（`@/`），增加了维护成本。

### 核心原因
- **编码规范不统一**：开发过程中未能严格遵守“组件名与文件名一致”和“统一使用路径别名”的最佳实践。

### 解决方案
- **统一组件命名**：确保每个 `.vue` 组件的 `name` 属性与其文件名保持一致（建议使用大驼峰式，如 `SongList.vue` -> `name: 'SongList'`）。
- **统一路径别名**：在所有 `import` 语句中，统一使用 `@/` 别名代替相对路径，以增强代码的可读性和可维护性。

---

## 7. Vue 自定义组件 v-model 用法

### 问题描述
在父组件中使用 `v-model:propName="value"` 为子组件绑定值时，出现语法报错或功能异常。

### 核心原因
`v-model` 在自定义组件上是一个语法糖，它等价于传递一个 `prop` 并监听一个 `update:propName` 事件。要使其正常工作，子组件必须正确声明 `props` 和 `emits`。

### 解决方案
1.  **子组件 (`SongListModal.vue`)**:
    -   使用 `defineProps` 接收父组件传来的值（如 `isOpen`）。
    -   使用 `defineEmits` 声明 `update:isOpen` 事件，用于通知父组件更新值。
    ```typescript
    // 接收 prop
    const props = defineProps<{ isOpen: boolean }>();
    // 声明事件
    const emit = defineEmits(['update:isOpen', 'confirm']);
    // 在需要关闭时调用
    emit('update:isOpen', false);
    ```

2.  **父组件 (`SongList.vue`)**:
    -   使用 `v-model:propName` 的完整写法，或直接使用 `v-model`（如果子组件的 prop 是 `modelValue`）。
    ```vue
    <!-- 完整写法 -->
    <SongListModal :isOpen="showModal" @update:isOpen="showModal = $event" @confirm="addSonglist" />

    <!-- v-model 语法糖 (等价于上方) -->
    <SongListModal v-model:isOpen="showModal" @confirm="addSonglist" />
    ```

---

## 8. VS Code 中 @ 别名路径报红 (Vetur 插件冲突)

### 问题描述
在 `.vue` 文件中，`import` 语句使用 `@/` 别名时出现红色波浪线，提示 `Cannot find module '...'`，但项目可以正常编译和运行。

### 核心原因
这是由于 VS Code 中同时启用了 **Vetur** (Vue 2 插件) 和 **Volar** (Vue 3 官方推荐插件) 导致的冲突。Vetur 无法正确解析 Vite + Vue 3 的路径别名，从而给出了错误的诊断信息。

### 解决方案
1.  **禁用 Vetur 插件**：
    -   在 VS Code 的“扩展”侧边栏中搜索 `Vetur`。
    -   点击 Vetur 插件的齿轮图标，选择“禁用(工作区)”。
2.  **确保 Volar 已启用**：
    -   在“扩展”中搜索 `Vue Language Features (Volar)` 并确保它已启用。
3.  **重启 TS Server**：
    -   按下 `Ctrl + Shift + P`，输入 `TypeScript: Restart TS Server` 并回车，以刷新编辑器的类型检查。

---
*更新日期：2026-03-12*
