import { Request, Response } from "express";
import db from "../models/db";
import path from "path";
import fs from "fs";
import crypto from "crypto";

// 工具函数：计算 MD5
const calculateMD5 = (filePath: string): string => {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash("md5");
  hashSum.update(fileBuffer);
  return hashSum.digest("hex");
};

// 工具函数：安全删除文件
const safeDeleteFile = (filePath: string) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`🗑️ 已清理文件: ${path.basename(filePath)}`);
    } catch (err) {
      console.error("❌ 清理文件失败:", err);
    }
  }
};

/**
 * 歌曲列表获取
 */
export const getMusicList = (req: Request, res: Response) => {
  try {
    const musics = db
      .prepare("SELECT * FROM allmusics ORDER BY created_at DESC")
      .all();
    res.status(200).json(musics);
  } catch (error) {
    console.error("获取音乐列表失败:", error);
    res.status(500).json({ error: "无法获取音乐列表" });
  }
};

/**
 * 歌曲上传处理
 */
export const uploadMusic = (req: Request, res: Response) => {
  const file = req.file;

  try {
    // 检查是否有文件上传
    if (!file) {
      res.status(400).json({
        error: "没有收到音乐文件",
        message: "请选择一个音频文件后重试",
      });
      return;
    }

    // 获取和验证元数据
    const { title, artist, album } = req.body as {
      title?: string;
      artist?: string;
      album?: string;
    };

    if (!title || title.trim() === "") {
      safeDeleteFile(file.path);
      res.status(400).json({
        error: "歌曲标题不能为空",
        message: "请提供有效的歌曲标题",
      });
      return;
    }

    // 计算文件指纹（MD5），用于检测重复上传
    const fingerprint = calculateMD5(file.path);
    const existingSong = db
      .prepare("SELECT id, title FROM allmusics WHERE fingerprint = ?")
      .get(fingerprint) as { id: number; title: string } | undefined;

    if (existingSong) {
      safeDeleteFile(file.path);
      res.status(409).json({
        error: "该音乐文件已存在",
        message: `文件已存在，对应歌曲为: ${existingSong.title}`,
        existingSong,
      });
      return;
    }

    // 构建文件 URL
    const fileUrl = `/uploads/music/${file.filename}`;

    // 插入数据库记录
    const insertStmt = db.prepare(`
      INSERT INTO allmusics (title, artist, album, filename, url, fingerprint)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = insertStmt.run(
      title.trim(),
      artist?.trim() || "未知歌手",
      album?.trim() || "未知专辑",
      file.filename,
      fileUrl,
      fingerprint,
    );

    console.log(`✅ 音乐文件上传成功: ${title} (${file.originalname})`);

    res.status(200).json({
      message: "上传成功",
      data: {
        id: info.lastInsertRowid,
        title: title.trim(),
        artist: artist?.trim() || "未知歌手",
        album: album?.trim() || "未知专辑",
        url: fileUrl,
        filename: file.filename,
        size: file.size,
      },
    });
  } catch (error) {
    // 清理已上传的文件
    if (file) safeDeleteFile(file.path);

    console.error("❌ 音乐上传错误:", error);

    // 检查是否是 multer 的文件大小限制错误
    if (error instanceof Error && error.message.includes("File too large")) {
      res.status(413).json({
        error: "文件太大",
        message: "上传的文件超过了 100MB 的限制，请选择更小的文件",
      });
      return;
    }

    // 检查是否是文件类型错误
    if (error instanceof Error && error.message.includes("不支持的文件类型")) {
      res.status(415).json({
        error: error.message,
        message: "请上传支持的音频格式文件",
      });
      return;
    }

    res.status(500).json({
      error: "服务器内部错误",
      message: "上传文件时发生错误，请稍后重试",
    });
  }
};
