import { Request, Response } from "express";
import musio from "../models/musio";
import path from "path";
import fs from "fs";
import crypto from "crypto";

// 工具函数：流式计算 MD5（避免 readFileSync 阻塞事件循环和大文件内存占用）
const calculateMD5 = (filePath: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("md5");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (data) => hash.update(data));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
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
 * 歌曲列表获取（带用户喜欢/收藏状态，支持分页）
 */
export const getMusicList = (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || 'default';
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;

  try {
    // 获取歌曲列表（默认不分页，显式传参时分页）
    let musics: Record<string, unknown>[];
    let total: number;

    if (hasPagination) {
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(200, Math.max(1, parseInt(req.query.limit as string) || 50));
      const offset = (page - 1) * limit;

      const totalRow = musio
        .prepare("SELECT COUNT(*) as count FROM allmusics")
        .get() as { count: number };
      total = totalRow.count;

      musics = musio
        .prepare("SELECT * FROM allmusics ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(limit, offset) as Record<string, unknown>[];
    } else {
      musics = musio
        .prepare("SELECT * FROM allmusics ORDER BY created_at DESC")
        .all() as Record<string, unknown>[];
      total = musics.length;
    }

    // 获取该用户的喜欢和收藏列表
    const likedSongs = musio
      .prepare("SELECT song_fp FROM user_likes WHERE user_id = ?")
      .all(userId) as { song_fp: string }[];

    const favoritedSongs = musio
      .prepare("SELECT song_fp FROM user_favorites WHERE user_id = ?")
      .all(userId) as { song_fp: string }[];

    const likedSet = new Set(likedSongs.map(s => s.song_fp));
    const favoritedSet = new Set(favoritedSongs.map(s => s.song_fp));

    // 附加喜欢/收藏状态
    const musicsWithStatus = (musics as any[]).map(song => ({
      ...song,
      is_liked: likedSet.has(song.fingerprint) ? 1 : 0,
      is_favorited: favoritedSet.has(song.fingerprint) ? 1 : 0,
    }));

    // 始终返回统一格式
    res.status(200).json({
      data: musicsWithStatus,
      total,
      page: hasPagination ? parseInt(req.query.page as string) || 1 : 1,
      limit: hasPagination ? parseInt(req.query.limit as string) || 50 : total,
    });
  } catch (error) {
    console.error("获取音乐列表失败:", error);
    res.status(500).json({ error: "无法获取音乐列表" });
  }
};

/**
 * 切换喜欢状态（事务原子操作）
 */
export const toggleLike = (req: Request, res: Response) => {
  const { user_id, song_fp } = req.body as { user_id: string; song_fp: string };

  if (user_id == null || song_fp == null) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    const result = musio.transaction(() => {
      const deleteResult = musio
        .prepare("DELETE FROM user_likes WHERE user_id = ? AND song_fp = ?")
        .run(user_id, song_fp);

      if (deleteResult.changes > 0) {
        return { is_liked: 0 };
      }

      const maxRow = musio.prepare("SELECT COALESCE(MAX(objects), 0) + 1 as next FROM user_likes").get() as { next: number };
      const song = musio.prepare("SELECT title FROM allmusics WHERE fingerprint = ?").get(song_fp) as { title: string } | undefined;
      const title = song?.title || '未知歌曲';
      musio
        .prepare("INSERT INTO user_likes (user_id, song_fp, title, objects) VALUES (?, ?, ?, ?)")
        .run(user_id, song_fp, title, maxRow.next);
      return { is_liked: 1 };
    })();

    res.status(200).json({ ...result, message: result.is_liked ? "已添加到喜欢" : "已取消喜欢" });
  } catch (error) {
    console.error("切换喜欢状态失败:", error);
    res.status(500).json({ error: "操作失败" });
  }
};

/**
 * 切换收藏状态（事务原子操作）
 */
export const toggleFavorite = (req: Request, res: Response) => {
  const { user_id, song_fp } = req.body as { user_id: string; song_fp: string };

  if (user_id == null || song_fp == null) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    const result = musio.transaction(() => {
      const deleteResult = musio
        .prepare("DELETE FROM user_favorites WHERE user_id = ? AND song_fp = ?")
        .run(user_id, song_fp);

      if (deleteResult.changes > 0) {
        return { is_favorited: 0 };
      }

      const maxRow = musio.prepare("SELECT COALESCE(MAX(objects), 0) + 1 as next FROM user_favorites").get() as { next: number };
      const song = musio.prepare("SELECT title FROM allmusics WHERE fingerprint = ?").get(song_fp) as { title: string } | undefined;
      const title = song?.title || '未知歌曲';
      musio
        .prepare("INSERT INTO user_favorites (user_id, song_fp, title, objects) VALUES (?, ?, ?, ?)")
        .run(user_id, song_fp, title, maxRow.next);
      return { is_favorited: 1 };
    })();

    res.status(200).json({ ...result, message: result.is_favorited ? "已添加到收藏" : "已取消收藏" });
  } catch (error) {
    console.error("切换收藏状态失败:", error);
    res.status(500).json({ error: "操作失败" });
  }
};

/**
 * 获取喜欢列表
 */
export const getLikedSongs = (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || 'default';

  try {
    const musics = musio
      .prepare(`
        SELECT m.*, 1 as is_liked,
          EXISTS(SELECT 1 FROM user_favorites f WHERE f.user_id = ? AND f.song_fp = m.fingerprint) as is_favorited
        FROM allmusics m
        INNER JOIN user_likes l ON m.fingerprint = l.song_fp
        WHERE l.user_id = ?
        ORDER BY l.created_at DESC
      `)
      .all(userId, userId);

    res.status(200).json(musics);
  } catch (error) {
    console.error("获取喜欢列表失败:", error);
    res.status(500).json({ error: "无法获取喜欢列表" });
  }
};

/**
 * 获取收藏列表
 */
export const getFavoritedSongs = (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || 'default';

  try {
    const musics = musio
      .prepare(`
        SELECT m.*, 1 as is_favorited,
          EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = ? AND l.song_fp = m.fingerprint) as is_liked
        FROM allmusics m
        INNER JOIN user_favorites f ON m.fingerprint = f.song_fp
        WHERE f.user_id = ?
        ORDER BY f.created_at DESC
      `)
      .all(userId, userId);

    res.status(200).json(musics);
  } catch (error) {
    console.error("获取收藏列表失败:", error);
    res.status(500).json({ error: "无法获取收藏列表" });
  }
};

/**
 * 记录播放历史（5秒内同一用户同一首歌不重复记录）
 */
export const recordPlay = (req: Request, res: Response) => {
  const { user_id, song_fp } = req.body as { user_id: string; song_fp: string };

  if (user_id == null || song_fp == null) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }

  try {
    musio.transaction(() => {
      const existing = musio
        .prepare("SELECT played_at FROM play_history WHERE user_id = ? AND song_fp = ?")
        .get(user_id, song_fp) as { played_at: string } | undefined;

      if (existing) {
        const recent = musio
          .prepare("SELECT id FROM play_history WHERE user_id = ? AND song_fp = ? AND played_at >= datetime('now', '-5 seconds')")
          .get(user_id, song_fp);

        if (!recent) {
          musio
            .prepare("UPDATE play_history SET objects = objects + 1, played_at = CURRENT_TIMESTAMP WHERE user_id = ? AND song_fp = ?")
            .run(user_id, song_fp);
        }
      } else {
        const song = musio.prepare("SELECT title FROM allmusics WHERE fingerprint = ?").get(song_fp) as { title: string } | undefined;
        const title = song?.title || '未知歌曲';
        musio
          .prepare("INSERT INTO play_history (user_id, song_fp, title, objects) VALUES (?, ?, ?, 1)")
          .run(user_id, song_fp, title);
      }
    })();
    res.status(200).json({ message: "播放记录已保存" });
  } catch (error) {
    console.error("记录播放历史失败:", error);
    res.status(500).json({ error: "操作失败" });
  }
};

/**
 * 获取听歌统计数据
 */
export const getListeningStats = (req: Request, res: Response) => {
  const userId = (req.query.user_id as string) || 'default';

  try {
    // 获取总播放次数
    const totalPlays = musio
      .prepare('SELECT COUNT(*) as count FROM play_history WHERE user_id = ?')
      .get(userId) as { count: number };

    // 获取最近7天每天的播放次数
    const weekData = musio
      .prepare(`
        SELECT
          CAST(strftime('%w', played_at) AS INTEGER) as day_of_week,
          COUNT(*) as count
        FROM play_history
        WHERE user_id = ? AND played_at >= datetime('now', '-7 days')
        GROUP BY day_of_week
        ORDER BY day_of_week
      `)
      .all(userId) as { day_of_week: number; count: number }[];

    // 获取最常听的艺术家
    const topArtists = musio
      .prepare(`
        SELECT m.artist, COUNT(*) as play_count
        FROM play_history ph
        JOIN allmusics m ON ph.song_fp = m.fingerprint
        WHERE ph.user_id = ?
        GROUP BY m.artist
        ORDER BY play_count DESC
        LIMIT 5
      `)
      .all(userId) as { artist: string; play_count: number }[];

    // 构建一周数据（周日到周六）
    const weekStats = Array(7).fill(0);
    weekData.forEach(item => {
      // SQLite 的 %w: 0=周日, 1=周一, ..., 6=周六
      // 转换为: 0=周一, 1=周二, ..., 6=周日
      const index = item.day_of_week === 0 ? 6 : item.day_of_week - 1;
      weekStats[index] = item.count;
    });

    res.status(200).json({
      total_plays: totalPlays.count,
      week_data: weekStats,
      top_artists: topArtists
    });
  } catch (error) {
    console.error("获取听歌统计失败:", error);
    res.status(500).json({ error: "获取统计数据失败" });
  }
};

/**
 * 转义 LIKE 通配符（包括反斜杠本身）
 */
const escapeLike = (str: string): string => {
  return str.replace(/[\\%_]/g, (ch) => `\\${ch}`);
};

/**
 * 搜索歌曲
 */
export const searchMusic = (req: Request, res: Response) => {
  const query = (req.query.q as string) || '';
  const userId = (req.query.user_id as string) || 'default';

  if (!query.trim()) {
    res.status(400).json({ error: "搜索关键词不能为空" });
    return;
  }

  try {
    const searchTerm = `%${escapeLike(query.trim())}%`;
    const musics = musio
      .prepare(`
        SELECT m.*,
          EXISTS(SELECT 1 FROM user_likes l WHERE l.user_id = ? AND l.song_fp = m.fingerprint) as is_liked,
          EXISTS(SELECT 1 FROM user_favorites f WHERE f.user_id = ? AND f.song_fp = m.fingerprint) as is_favorited
        FROM allmusics m
        WHERE m.title LIKE ? ESCAPE '\\' OR m.artist LIKE ? ESCAPE '\\' OR m.album LIKE ? ESCAPE '\\'
        ORDER BY m.created_at DESC
        LIMIT 50
      `)
      .all(userId, userId, searchTerm, searchTerm, searchTerm);

    res.status(200).json(musics);
  } catch (error) {
    console.error("搜索歌曲失败:", error);
    res.status(500).json({ error: "搜索失败" });
  }
};

/**
 * 歌曲上传处理
 */
export const uploadMusic = async (req: Request, res: Response) => {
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
    const fingerprint = await calculateMD5(file.path);
    const existingSong = musio
      .prepare("SELECT fingerprint, title FROM allmusics WHERE fingerprint = ?")
      .get(fingerprint) as { fingerprint: string; title: string } | undefined;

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

    // 提取文件格式
    const format = path.extname(file.originalname).slice(1).toLowerCase();
    const fileSize = file.size;

    // 获取下一个 objects 值
    const maxRow = musio.prepare("SELECT COALESCE(MAX(objects), 0) + 1 as next FROM allmusics").get() as { next: number };

    // 插入数据库记录
    const insertStmt = musio.prepare(`
      INSERT INTO allmusics (title, artist, album, filename, url, size, format, fingerprint, objects)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertStmt.run(
      title.trim(),
      artist?.trim() || "未知歌手",
      album?.trim() || "未知专辑",
      file.filename,
      fileUrl,
      fileSize,
      format,
      fingerprint,
      maxRow.next,
    );

    console.log(`✅ 音乐文件上传成功: ${title}`);

    res.status(200).json({
      message: "上传成功",
      data: {
        fingerprint,
        title: title.trim(),
        artist: artist?.trim() || "未知歌手",
        album: album?.trim() || "未知专辑",
        url: fileUrl,
        filename: file.filename,
        size: fileSize,
        format: format,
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

/**
 * [Admin] 获取歌曲列表（分页，无用户状态）
 */
export const adminGetSongs = (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
  const offset = (page - 1) * limit;
  const search = (req.query.search as string) || '';

  try {
    const searchTerm = search.trim() ? `%${escapeLike(search.trim())}%` : null;

    let songs, total;
    if (searchTerm) {
      songs = musio
        .prepare(
          "SELECT * FROM allmusics WHERE title LIKE ? ESCAPE '\\' OR artist LIKE ? ESCAPE '\\' OR album LIKE ? ESCAPE '\\' ORDER BY created_at DESC LIMIT ? OFFSET ?"
        )
        .all(searchTerm, searchTerm, searchTerm, limit, offset);
      total = (musio
        .prepare(
          "SELECT COUNT(*) as count FROM allmusics WHERE title LIKE ? ESCAPE '\\' OR artist LIKE ? ESCAPE '\\' OR album LIKE ? ESCAPE '\\'"
        )
        .get(searchTerm, searchTerm, searchTerm) as { count: number }).count;
    } else {
      songs = musio
        .prepare("SELECT * FROM allmusics ORDER BY created_at DESC LIMIT ? OFFSET ?")
        .all(limit, offset);
      total = (musio.prepare("SELECT COUNT(*) as count FROM allmusics").get() as { count: number }).count;
    }

    res.status(200).json({ songs, total, page, limit });
  } catch (error) {
    console.error("获取歌曲列表失败:", error);
    res.status(500).json({ error: "获取歌曲列表失败" });
  }
};

/**
 * [Admin] 更新歌曲信息
 */
export const adminUpdateSong = (req: Request, res: Response) => {
  const songFp = req.params.fp;
  const { title, artist, album } = req.body as { title?: string; artist?: string; album?: string };

  if (!songFp) {
    res.status(400).json({ error: "无效的歌曲标识" });
    return;
  }

  if (!title?.trim()) {
    res.status(400).json({ error: "歌曲标题不能为空" });
    return;
  }

  try {
    const result = musio
      .prepare("UPDATE allmusics SET title = ?, artist = ?, album = ? WHERE fingerprint = ?")
      .run(title.trim(), artist?.trim() || "未知歌手", album?.trim() || "未知专辑", songFp);

    if (result.changes === 0) {
      res.status(404).json({ error: "歌曲不存在" });
      return;
    }

    const updated = musio.prepare("SELECT * FROM allmusics WHERE fingerprint = ?").get(songFp);
    res.status(200).json({ message: "更新成功", data: updated });
  } catch (error) {
    console.error("更新歌曲失败:", error);
    res.status(500).json({ error: "更新歌曲失败" });
  }
};

/**
 * [Admin] 删除歌曲（级联清理所有关联数据 + 物理文件）
 */
export const adminDeleteSong = (req: Request, res: Response) => {
  const songFp = req.params.fp;

  if (!songFp) {
    res.status(400).json({ error: "无效的歌曲标识" });
    return;
  }

  try {
    // 先获取文件路径
    const song = musio.prepare("SELECT filename FROM allmusics WHERE fingerprint = ?").get(songFp) as { filename: string } | undefined;

    if (!song) {
      res.status(404).json({ error: "歌曲不存在" });
      return;
    }

    // 级联删除所有关联数据（事务保证原子性）
    musio.transaction(() => {
      musio.prepare("DELETE FROM user_likes WHERE song_fp = ?").run(songFp);
      musio.prepare("DELETE FROM user_favorites WHERE song_fp = ?").run(songFp);
      musio.prepare("DELETE FROM playlist_songs WHERE song_fp = ?").run(songFp);
      musio.prepare("DELETE FROM play_history WHERE song_fp = ?").run(songFp);
      musio.prepare("DELETE FROM allmusics WHERE fingerprint = ?").run(songFp);
    })();

    // 删除物理文件
    const filePath = path.join(__dirname, "../../uploads/music", song.filename);
    safeDeleteFile(filePath);

    res.status(200).json({ message: "歌曲已删除" });
  } catch (error) {
    console.error("删除歌曲失败:", error);
    res.status(500).json({ error: "删除歌曲失败" });
  }
};

/**
 * 通过指纹查询歌曲信息（NFC 音乐分享）
 */
export const getSongByFingerprint = (req: Request, res: Response) => {
  const { fp } = req.params;

  if (!fp || typeof fp !== "string") {
    res.status(400).json({ error: "缺少指纹参数" });
    return;
  }

  try {
    const song = musio
      .prepare("SELECT * FROM allmusics WHERE fingerprint = ?")
      .get(fp);

    if (!song) {
      res.status(404).json({ error: "歌曲不存在" });
      return;
    }

    res.status(200).json({ data: song });
  } catch (error) {
    console.error("查询歌曲失败:", error);
    res.status(500).json({ error: "查询歌曲失败" });
  }
};
