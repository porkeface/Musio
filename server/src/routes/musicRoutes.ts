import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { getMusicList, uploadMusic, toggleLike, toggleFavorite, getLikedSongs, getFavoritedSongs, searchMusic, recordPlay, getListeningStats, adminGetSongs, adminUpdateSong, adminDeleteSong, getSongByFingerprint } from "../controllers/musicController";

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
  const allowedExtensions = [".mp3", ".mp4", ".wav", ".ogg", ".flac", ".aac", ".webm", ".m4a", ".wma", ".aiff"];
  
  const ext = path.extname(file.originalname).toLowerCase();
  
  const allowedMimes = [
    "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg",
    "audio/flac", "audio/aac", "audio/webm", "audio/m4a",
    "audio/x-wav", "audio/x-flac", "audio/wma", "audio/x-aiff",
  ];

  if (allowedExtensions.includes(ext)) {
    cb(null, true);
    return;
  }

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
    return;
  }

  cb(new Error(`不支持的文件类型: ${ext} (MIME: ${file.mimetype})`));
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
router.get("/likes", getLikedSongs);
router.get("/favorites", getFavoritedSongs);
router.get("/search", searchMusic);
router.get("/stats", getListeningStats);
router.get("/by-fingerprint/:fp", getSongByFingerprint);
router.post("/like", toggleLike);
router.post("/favorite", toggleFavorite);
router.post("/record-play", recordPlay);
router.post("/upload", upload.single("musicFile"), uploadMusic);

// Admin 路由
router.get("/admin/songs", adminGetSongs);
router.put("/admin/songs/:fp", adminUpdateSong);
router.delete("/admin/songs/:fp", adminDeleteSong);

export default router;
