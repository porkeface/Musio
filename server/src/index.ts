import express from 'express';
import cors from 'cors';
import path from 'path';

// 1. 初始化数据库及表结构 (通过导入触发 db.exec)
import './models/Music';
import './models/Songlist';

// 2. 引入路由
import musicRoutes from './routes/musicRoutes';
import songlistRoutes from './routes/songlistRoutes';

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 静态资源托管
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 路由注册
app.use('/api/music', musicRoutes);
app.use('/api/songlists', songlistRoutes);

// 向后兼容旧的 /upload 路径 (Admin.vue 使用)
app.use('/', musicRoutes); 

const PORT = 3000;
app.listen(PORT, '0.0.0.0',() => {
  console.log(`🚀 后端服务器已模块化重构，监听端口 ${PORT}`);
});
