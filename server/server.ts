import express, { Request, Response } from 'express'; // 引入 express 框架及其类型定义
import multer from 'multer'; // 引入 multer，用于处理文件上传（multipart/form-data）
import cors from 'cors'; // 引入 cors，用于解决跨域请求问题
import path from 'path'; // 引入 path，用于处理文件路径
import fs from 'fs'; // 引入 fs，用于操作文件系统
import crypto from 'crypto'; // 引入 crypto，用于生成文件指纹（如 MD5）
import db from './db'; // 引入自定义的数据库连接实例

const app = express(); // 创建 Express 应用实例

// 中间件配置
app.use(cors()); // 允许所有源进行跨域请求
app.use(express.json()); // 自动解析请求体中的 JSON 格式数据

// 配置静态文件服务：将 '/uploads' 路径映射到本地的 'uploads' 目录，方便前端通过 URL 访问上传的文件
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 确保上传目录存在，如果不存在则自动创建
const uploadDir = path.join(__dirname, 'uploads', 'music');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置 multer 存储策略
const storage = multer.diskStorage({
  // 决定文件保存的目录
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadDir); 
  },
  // 决定保存的文件名
  filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    // 生成唯一后缀：当前时间戳 + 随机数，防止文件名冲突
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname); // 获取原文件的后缀名
    cb(null, file.fieldname + '-' + uniqueSuffix + ext); // 拼接成新文件名
  }
});

const upload = multer({ storage }); // 创建上传中间件实例

/**
 * 接口：接收前端发来的 POST 请求，上传音乐文件
 * 路由：/upload
 * 参数：musicFile (文件字段名)
 */
app.post('/upload', upload.single('musicFile'), (req: Request, res: Response): void => {
  try {
    const file = req.file; // multer 处理后的文件信息
    const { title, artist, album } = req.body as { title: string; artist: string; album: string }; // 请求体中的文本字段

    // 如果没有收到文件，返回 400 错误
    if (!file) {
      res.status(400).json({ error: '没有收到音乐文件，请重试' });
      return; 
    }

    // 构建文件在服务器上的访问路径（注意：这里应该与上面的静态托管路径保持一致）
    const fileUrl = `/music/${file.filename}`;

    // 💡 计算文件指纹 (MD5)
    const fileBuffer = fs.readFileSync(file.path);
    const hashSum = crypto.createHash('md5');
    hashSum.update(fileBuffer);
    const fingerprint = hashSum.digest('hex');

    // 💡 核心操作：将音乐信息写入 SQLite 数据库
    // 注意：这里使用的是 'allmusics' 表，请确保数据库中表名正确
    const insertStmt = db.prepare(`
      INSERT INTO allmusics (title, artist, album, filename, url, fingerprint)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    // 执行 SQL 插入操作，并获取执行结果
    const info = insertStmt.run(title, artist, album, file.filename, fileUrl, fingerprint);

    console.log(`✅ 成功将歌曲 [${title}] 写入数据库，指纹: ${fingerprint}，数据库 ID: ${info.lastInsertRowid}`);

    // 返回成功响应给前端
    res.status(200).json({
      message: '上传并入库成功',
      data: {
        id: info.lastInsertRowid, // 返回新插入记录的 ID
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

/**
 * 接口：获取所有音乐列表
 * 路由：/api/music/list
 */
app.get('/api/music/list', (req: Request, res: Response) => {
  try {
    // 从数据库中查询所有音乐信息，按创建时间倒序排列
    // 注意：这里统一使用 'allmusics' 表名
    const musics = db.prepare('SELECT * FROM allmusics ORDER BY created_at DESC').all();
    res.status(200).json(musics);
  } catch (error) {
    console.error('获取音乐列表失败:', error);
    res.status(500).json({ error: '无法获取音乐列表' });
  }
});

// 设置监听端口并启动服务器
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 TS 后端服务器已启动，正在监听端口 ${PORT}`);
});