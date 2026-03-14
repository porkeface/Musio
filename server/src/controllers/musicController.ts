import { Request, Response } from 'express';
import db from '../models/db';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// 工具函数：计算 MD5
const calculateMD5 = (filePath: string): string => {
  const fileBuffer = fs.readFileSync(filePath);
  const hashSum = crypto.createHash('md5');
  hashSum.update(fileBuffer);
  return hashSum.digest('hex');
};

// 工具函数：安全删除文件
const safeDeleteFile = (filePath: string) => {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`🗑️ 已清理文件: ${path.basename(filePath)}`);
    } catch (err) {
      console.error('❌ 清理文件失败:', err);
    }
  }
};

/**
 * 歌曲列表获取
 */
export const getMusicList = (req: Request, res: Response) => {
  try {
    const musics = db.prepare('SELECT * FROM allmusics ORDER BY created_at DESC').all();
    res.status(200).json(musics);
  } catch (error) {
    console.error('获取音乐列表失败:', error);
    res.status(500).json({ error: '无法获取音乐列表' });
  }
};

/**
 * 歌曲上传处理
 */
export const uploadMusic = (req: Request, res: Response) => {
  const file = req.file; 
  try {
    const { title, artist, album } = req.body as { title: string; artist: string; album: string };
    if (!file) {
      res.status(400).json({ error: '没有收到音乐文件，请重试' });
      return; 
    }

    const fingerprint = calculateMD5(file.path);
    const existingSong = db.prepare('SELECT id, title FROM allmusics WHERE fingerprint = ?').get(fingerprint) as { id: number; title: string } | undefined;
    
    if (existingSong) {
      safeDeleteFile(file.path);
      res.status(409).json({ error: '该音乐文件已存在，请勿重复上传', existingSong });
      return;
    }

    const fileUrl = `/uploads/music/${file.filename}`;
    const insertStmt = db.prepare(`
      INSERT INTO allmusics (title, artist, album, filename, url, fingerprint)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = insertStmt.run(title, artist, album, file.filename, fileUrl, fingerprint);

    res.status(200).json({
      message: '上传成功',
      data: { id: info.lastInsertRowid, title, artist, album, url: fileUrl }
    });
  } catch (error) {
    if (file) safeDeleteFile(file.path);
    res.status(500).json({ error: '服务器内部错误' });
  }
};
