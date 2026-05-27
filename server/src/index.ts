import express from "express";
import cors from "cors";
import path from "path";

// 1. 初始化数据库及表结构 (通过导入触发 musio.exec)
import "./models/allmusics";
import "./models/songlists";
import "./models/userLikes";
import "./models/userFavorites";
import "./models/playlistSongs";
import "./models/playHistory";

// 2. 引入路由
import musicRoutes from "./routes/musicRoutes";
import songlistRoutes from "./routes/songlistRoutes";
import adminRoutes from "./routes/adminRoutes";

const app = express();

// 中间件
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(s => s.trim())
  : ['http://localhost:8080', 'http://localhost:5173'];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '10mb' }));

// 静态资源托管
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// 路由注册
app.use("/api/music", musicRoutes);
app.use("/api/songlists", songlistRoutes);
app.use("/api/admin", adminRoutes);

// 全局错误处理中间件 - 必须放在所有路由之后
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error("❌ 错误捕获:", err);

    // 如果响应头已发送，交给 Express 默认处理
    if (res.headersSent) {
      next(err);
      return;
    }

    // 处理 multer 文件大小限制错误
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({
        error: "文件太大",
        message: "上传的文件超过了 100MB 的限制，请选择更小的文件",
      });
      return;
    }

    // 处理 multer 其他限制错误
    if (err.code === "LIMIT_PART_COUNT") {
      res.status(400).json({
        error: "表单字段过多",
        message: "请求中的表单字段过多",
      });
      return;
    }

    // 处理 multer 文件过多错误
    if (err.code === "LIMIT_FILE_COUNT") {
      res.status(400).json({
        error: "文件过多",
        message: "一次最多只能上传 10 个文件",
      });
      return;
    }

    // 处理自定义文件类型验证错误
    if (err.message && err.message.includes("不支持的文件类型")) {
      res.status(415).json({
        error: err.message,
        message:
          "请上传支持的音频格式文件 (mp3, wav, ogg, flac, aac, webm, m4a)",
      });
      return;
    }

    // 处理网络错误
    if (err.message === "网络连接失败") {
      res.status(503).json({
        error: "网络连接失败",
        message: "请检查您的网络连接",
      });
      return;
    }

    // 默认服务器错误
    res.status(500).json({
      error: "服务器内部错误",
      message:
        process.env.NODE_ENV === "development"
          ? err.message
          : "上传文件时发生错误，请稍后重试",
    });
  },
);

const PORT = parseInt(process.env.PORT || '3000', 10);
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 后端服务器已模块化重构，监听端口 ${PORT}`);
});
