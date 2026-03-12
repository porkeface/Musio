# myWebsite - 个人音乐网站项目

本项目是一个全栈 Web 应用，包含基于 Vue 3 的前端和基于 Node.js (Express) + SQLite 的后端。

## 目录结构

- `frontend/`: 前端项目目录 (Vite + Vue 3 + TypeScript)
- `server/`: 后端项目目录 (Express + SQLite + TypeScript)

## 快速启动

### 1. 启动后端 (Server)
进入 `server` 目录并启动开发服务器：
```bash
cd server
npm install  # 首次运行需安装依赖
npm run dev
```
后端将运行在 `http://localhost:3000`。

### 2. 启动前端 (Frontend)
进入 `frontend` 目录并启动 Vite 开发服务器：
```bash
cd frontend
npm install  # 首次运行需安装依赖
npm run dev
```
前端将运行在 `http://localhost:8080`。

## 常见问题解决
详细的问题排查记录请参考：[troubleshooting.md](./troubleshooting.md)
