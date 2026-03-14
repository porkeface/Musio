import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getMusicList, uploadMusic } from '../controllers/musicController';

const router = express.Router();

// 确保上传目录存在
const uploadDir = path.join(__dirname, '../../uploads/music');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置 multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// 路由定义
router.get('/list', getMusicList);
router.post('/upload', upload.single('musicFile'), uploadMusic);

export default router;
