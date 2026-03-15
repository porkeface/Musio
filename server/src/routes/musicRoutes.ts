import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getMusicList, uploadMusic } from "../controllers/musicController";

const router = express.Router();

// 确保上传目录存在
const uploadDir = path.join(__dirname, "../../uploads/music");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置 multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname),
    );
  },
});

// 文件类型验证
const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) => {
  // 允许的音频 MIME 类型
  const allowedMimes = [
    "audio/mpeg",
    "audio/mp4",
    "audio/wav",
    "audio/ogg",
    "audio/flac",
    "audio/aac",
    "audio/webm",
    "audio/m4a",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `不支持的文件类型: ${file.mimetype}。仅支持音频文件 (mp3, mp4, wav, ogg, flac, aac, webm, m4a)`,
      ),
    );
  }
};

// 创建 multer 实例，添加文件大小限制 (100MB)
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

// 路由定义
router.get("/list", getMusicList);
router.post("/upload", upload.single("musicFile"), uploadMusic);

export default router;
