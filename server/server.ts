import express, { Request, Response } from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import db from './db'; 

const app = express();
app.use(cors());
app.use(express.json()); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
const uploadDir = path.join(__dirname, 'uploads', 'music');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadDir); 
  },
  filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname); 
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

const upload = multer({ storage });

// 接收前端发来的 POST 请求
app.post('/api/admin/music/upload', upload.single('musicFile'), (req: Request, res: Response): void => {
  try {
    const file = req.file;
    const { title, artist, album } = req.body as { title: string; artist: string; album: string }; 

    if (!file) {
      res.status(400).json({ error: '没有收到音乐文件，请重试' });
      return; 
    }

    const fileUrl = `/uploads/music/${file.filename}`;

    // 💡 核心更新：将数据写入 SQLite 数据库
    const insertStmt = db.prepare(`
      INSERT INTO musics (title, artist, album, filename, url)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    // 执行插入操作，并获取插入的结果 (info.lastInsertRowid 是刚插入的这条数据的 ID)
    const info = insertStmt.run(title, artist, album, file.filename, fileUrl);

    console.log(`✅ 成功将歌曲 [${title}] 写入数据库，数据库 ID: ${info.lastInsertRowid}`);

    // 返回给前端
    res.status(200).json({
      message: '上传并入库成功',
      data: {
        id: info.lastInsertRowid, // 把数据库 ID 也返回给前端
        title,
        artist,
        album,
        filename: file.filename,
        url: fileUrl 
      }
    });

  } catch (error) {
    console.error('上传或数据库写入发生错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 获取所有音乐列表
app.get('/api/music/list', (req: Request, res: Response) => {
  try {
    const musics = db.prepare('SELECT * FROM musics ORDER BY created_at DESC').all();
    res.status(200).json(musics);
  } catch (error) {
    console.error('获取音乐列表失败:', error);
    res.status(500).json({ error: '无法获取音乐列表' });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 TS 后端服务器已启动，正在监听端口 ${PORT}`);
});