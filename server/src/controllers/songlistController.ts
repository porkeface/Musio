import { Request, Response } from 'express';
import musio from '../models/musio';

/**
 * 获取歌单列表
 */
export const getSonglists = (req: Request, res: Response) => {
  try {
    const songlists = musio.prepare(`
      SELECT
        s.id,
        s.name,
        s.route_to as "to",
        COUNT(ps.song_fp) as song_count
      FROM songlists s
      LEFT JOIN playlist_songs ps ON s.id = ps.playlist_id
      GROUP BY s.id, s.name, s.route_to
      ORDER BY s.created_at ASC
    `).all();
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
  const { id, name, to } = req.body as { id: string; name: string; to: string };

  if (!id || !name || !to) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    // 获取下一个 objects 值
    const maxRow = musio.prepare("SELECT COALESCE(MAX(objects), 0) + 1 as next FROM songlists").get() as { next: number };
    const insertStmt = musio.prepare('INSERT INTO songlists (id, name, route_to, objects) VALUES (?, ?, ?, ?)');
    insertStmt.run(id, name, to, maxRow.next);
    res.status(200).json({ message: '歌单创建成功', data: { id, name, to } });
  } catch (error) {
    console.error('创建歌单失败:', error);
    res.status(500).json({ error: '无法创建歌单' });
  }
};

/**
 * 删除歌单
 */
export const deleteSonglist = (req: Request, res: Response) => {
  const { id } = req.body as { id: string };

  if (!id) {
    res.status(400).json({ error: "缺少歌单ID" });
    return;
  }

  try {
    // 删除歌单及其歌曲关联（事务保证原子性）
    const result = musio.transaction(() => {
      musio.prepare('DELETE FROM playlist_songs WHERE playlist_id = ?').run(id);
      return musio.prepare('DELETE FROM songlists WHERE id = ?').run(id);
    })();
    if (result.changes === 0) {
      res.status(404).json({ error: '歌单不存在' });
      return;
    }
    res.status(200).json({ message: '歌单删除成功' });
  } catch (error) {
    console.error('删除歌单失败:', error);
    res.status(500).json({ error: '无法删除歌单' });
  }
};

/**
 * 获取歌单中的歌曲列表
 */
export const getSonglistSongs = (req: Request, res: Response) => {
  const playlistId = req.params.id;

  if (!playlistId) {
    res.status(400).json({ error: "缺少歌单ID" });
    return;
  }

  const userId = (req.query.user_id as string) || 'default';

  try {
    const musics = musio
      .prepare(`
        SELECT m.*,
          EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = ? AND l.song_fp = m.fingerprint) as is_liked,
          EXISTS(SELECT 1 FROM user_favorites f WHERE f.user_id = ? AND f.song_fp = m.fingerprint) as is_favorited
        FROM allmusics m
        INNER JOIN playlist_songs ps ON m.fingerprint = ps.song_fp
        WHERE ps.playlist_id = ?
        ORDER BY ps.added_at DESC
      `)
      .all(userId, userId, playlistId);

    res.status(200).json(musics);
  } catch (error) {
    console.error('获取歌单歌曲失败:', error);
    res.status(500).json({ error: '无法获取歌单歌曲' });
  }
};

/**
 * 添加歌曲到歌单
 */
export const addSongToPlaylist = (req: Request, res: Response) => {
  const { playlist_id, song_fp } = req.body as { playlist_id: string; song_fp: string };

  if (!playlist_id || !song_fp) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    // 检查是否已存在
    const exists = musio
      .prepare('SELECT 1 FROM playlist_songs WHERE playlist_id = ? AND song_fp = ?')
      .get(playlist_id, song_fp);
    if (exists) {
      res.status(200).json({ message: '歌曲已在歌单中' });
      return;
    }

    const maxRow = musio.prepare("SELECT COALESCE(MAX(objects), 0) + 1 as next FROM playlist_songs WHERE playlist_id = ?").get(playlist_id) as { next: number };
    const song = musio.prepare("SELECT title FROM allmusics WHERE fingerprint = ?").get(song_fp) as { title: string } | undefined;
    const title = song?.title || '未知歌曲';
    musio
      .prepare('INSERT INTO playlist_songs (playlist_id, song_fp, title, objects) VALUES (?, ?, ?, ?)')
      .run(playlist_id, song_fp, title, maxRow.next);
    res.status(200).json({ message: '已添加到歌单' });
  } catch (error) {
    console.error('添加到歌单失败:', error);
    res.status(500).json({ error: '操作失败' });
  }
};

/**
 * 从歌单移除歌曲
 */
export const removeSongFromPlaylist = (req: Request, res: Response) => {
  const { playlist_id, song_fp } = req.body as { playlist_id: string; song_fp: string };

  if (!playlist_id || !song_fp) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    musio
      .prepare('DELETE FROM playlist_songs WHERE playlist_id = ? AND song_fp = ?')
      .run(playlist_id, song_fp);
    res.status(200).json({ message: '已从歌单移除' });
  } catch (error) {
    console.error('从歌单移除失败:', error);
    res.status(500).json({ error: '操作失败' });
  }
};

/**
 * 更新歌单名称
 */
export const updateSonglist = (req: Request, res: Response) => {
  const { id, name } = req.body as { id: string; name: string };

  if (!id || !name) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    const result = musio.prepare('UPDATE songlists SET name = ? WHERE id = ?').run(name, id);
    if (result.changes === 0) {
      res.status(404).json({ error: '歌单不存在' });
      return;
    }
    res.status(200).json({ message: '歌单名称已更新' });
  } catch (error) {
    console.error('更新歌单失败:', error);
    res.status(500).json({ error: '操作失败' });
  }
};
