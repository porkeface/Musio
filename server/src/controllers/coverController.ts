/**
 * 封面提取控制器
 * 从音频文件中提取内嵌封面，返回图片数据
 */
import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { parseFile } from 'music-metadata';
import musio from '../models/musio';

// 内存缓存：fingerprint → { buffer, mime, etag }
const coverCache = new Map<string, { buffer: Buffer; mime: string; etag: string }>();

/**
 * GET /api/cover/:fingerprint
 * 返回歌曲内嵌封面图片，无封面返回 404
 */
export const getCover = async (req: Request, res: Response): Promise<void> => {
  const fingerprint = req.params.fingerprint as string;

  if (!fingerprint) {
    res.status(400).json({ error: '缺少 fingerprint 参数' });
    return;
  }

  // 检查缓存
  const cached = coverCache.get(fingerprint);
  if (cached) {
    // 支持 304 缓存
    const clientEtag = req.headers['if-none-match'];
    if (typeof clientEtag === 'string' && clientEtag === cached.etag) {
      res.status(304).end();
      return;
    }
    res.set('Content-Type', cached.mime);
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('ETag', cached.etag);
    res.send(cached.buffer);
    return;
  }

  // 从数据库查找歌曲文件
  const song = musio
    .prepare('SELECT filename FROM allmusics WHERE fingerprint = ?')
    .get(fingerprint) as { filename: string } | undefined;

  if (!song) {
    res.status(404).json({ error: '歌曲不存在' });
    return;
  }

  const filePath = path.join(__dirname, '../../uploads/music', song.filename);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: '音频文件不存在' });
    return;
  }

  try {
    const metadata = await parseFile(filePath);
    const pic = metadata.common.picture?.[0];

    if (!pic) {
      // 无封面，缓存空结果
      coverCache.set(fingerprint, { buffer: Buffer.alloc(0), mime: '', etag: '' });
      res.status(404).json({ error: '该歌曲无内嵌封面' });
      return;
    }

    const buffer = Buffer.from(pic.data);
    const etag = `"${fingerprint}-${buffer.length}"`;

    // 缓存
    coverCache.set(fingerprint, { buffer, mime: pic.format, etag });

    res.set('Content-Type', pic.format);
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('ETag', etag);
    res.send(buffer);
  } catch (err) {
    console.error('封面提取失败:', err);
    res.status(500).json({ error: '封面提取失败' });
  }
};
