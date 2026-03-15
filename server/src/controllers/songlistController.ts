import { Request, Response } from 'express';
import musio from '../models/musio';

/**
 * 获取歌单列表
 */
export const getSonglists = (req: Request, res: Response) => {
  try {
    const songlists = musio.prepare('SELECT id, name, route_to as "to" FROM songlists ORDER BY created_at ASC').all();
    res.status(200).json(songlists);
  } catch (error) {
    console.error('获取歌单列表失败:', error);
    res.status(500).json({ error: '无法获取歌单列表' });
  }
};

/**
 * 创建新歌单
 */
export const createSonglist = (req: Request, res: Response) => {
  try {
    const { id, name, to } = req.body as { id: string; name: string; to: string };
    const insertStmt = musio.prepare('INSERT INTO songlists (id, name, route_to) VALUES (?, ?, ?)');
    insertStmt.run(id, name, to);
    res.status(200).json({ message: '歌单创建成功', data: { id, name, to } });
  } catch (error) {
    console.error('创建歌单失败:', error);
    res.status(500).json({ error: '无法创建歌单' });
  }
};
