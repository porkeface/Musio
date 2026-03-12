import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import VueSetupExtend from 'vite-plugin-vue-setup-extend'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    VueSetupExtend(), // 让 Vue 组件支持 name 属性
    vueDevTools(),
  ],
// vite.config.ts
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
server: {
    host: true,      // 监听所有地址
    port: 8080,      // 端口号
    open: false,     // 是否自动打开浏览器
    strictPort: true, // 端口被占用时直接退出
    
    // 添加 信任主机 允许访问
    allowedHosts: [
      '7bf4ff740637.ngrok-free.app', 
      'localhost', // 通常本地开发也需要
    ],
  },
   base: process.env.NODE_ENV === 'production' ? '/myWebsite/' : '/',
})
