/**
 * AI 分析控制器
 */
import { Request, Response } from 'express';
import path from 'path';
import musio from '../models/musio';
import { analyzeAudioFeatures, getSmartRecommendations, calculateSimilarity } from '../services/aiAnalysis';
import { aiTaskQueue } from '../services/taskQueue';
import { getFeaturesFromDb, saveFeaturesToDb, getAllFeatures } from '../services/audioFeaturesRepo';

/** POST /api/ai/analyze/:fingerprint
 * 分析单首歌曲
 */
export const analyzeSong = async (req: Request, res: Response): Promise<void> => {
  const fingerprint = req.params.fingerprint as string;

  if (!fingerprint) {
    res.status(400).json({ error: '缺少 fingerprint 参数' });
    return;
  }

  const song = musio
    .prepare('SELECT * FROM allmusics WHERE fingerprint = ?')
    .get(fingerprint) as Record<string, unknown> | undefined;

  if (!song) {
    res.status(404).json({ error: '歌曲不存在' });
    return;
  }

  const filePath = path.join(__dirname, '../../uploads/music', song.filename as string);

  try {
    const features = await analyzeAudioFeatures(filePath, {
      title: song.title as string,
      artist: song.artist as string,
      filename: song.filename as string,
    });

    features.fingerprint = fingerprint;
    saveFeaturesToDb(features);

    res.status(200).json({ message: '分析完成', data: features });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '分析失败';
    console.error(`分析歌曲 ${fingerprint} 失败:`, err);
    res.status(500).json({ error: msg });
  }
};

/**
 * POST /api/ai/analyze-all
 * 批量分析所有未分析的歌曲
 */
export const analyzeAll = (_req: Request, res: Response): void => {
  const unanalyzed = musio
    .prepare(`
      SELECT m.fingerprint, m.title, m.artist, m.filename
      FROM allmusics m
      LEFT JOIN audio_features af ON m.fingerprint = af.fingerprint
      WHERE af.fingerprint IS NULL
    `)
    .all() as Array<Record<string, unknown>>;

  if (unanalyzed.length === 0) {
    res.status(200).json({ message: '所有歌曲均已分析', enqueued: 0 });
    return;
  }

  let enqueued = 0;

  for (const song of unanalyzed) {
    const fp = song.fingerprint as string;
    const filePath = path.join(__dirname, '../../uploads/music', song.filename as string);

    aiTaskQueue
      .enqueue(`analyze-${fp}`, async () => {
        const features = await analyzeAudioFeatures(filePath, {
          title: song.title as string,
          artist: song.artist as string,
          filename: song.filename as string,
        });
        features.fingerprint = fp;
        saveFeaturesToDb(features);
        return features;
      })
      .catch((err) => {
        console.error(`批量分析歌曲 ${fp} 失败:`, err);
      });

    enqueued++;
  }

  res.status(202).json({
    message: `已将 ${enqueued} 首歌曲加入分析队列`,
    enqueued,
    queueStatus: { active: aiTaskQueue.activeCount, pending: aiTaskQueue.pendingCount },
  });
};

/**
 * GET /api/ai/recommendations/:fingerprint
 * 获取智能推荐
 */
export const getRecommendations = (req: Request, res: Response): void => {
  const fingerprint = req.params.fingerprint as string;
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 10));

  const currentFeatures = getFeaturesFromDb(fingerprint);
  if (!currentFeatures) {
    res.status(404).json({ error: '该歌曲尚未分析，请先分析后再获取推荐' });
    return;
  }

  const allFeatures = getAllFeatures();
  const recommendations = getSmartRecommendations(currentFeatures, allFeatures, limit);

  const results = recommendations.map((fp) => {
    const song = musio
      .prepare('SELECT title, artist, album FROM allmusics WHERE fingerprint = ?')
      .get(fp) as Record<string, unknown> | undefined;
    const features = getFeaturesFromDb(fp);
    const similarity = features ? calculateSimilarity(currentFeatures, features) : 0;

    return {
      fingerprint: fp,
      title: song?.title ?? '未知',
      artist: song?.artist ?? '未知',
      album: song?.album ?? '',
      similarity,
      mood: features?.mood ?? 'unknown',
      genre: features?.genre ?? 'unknown',
    };
  });

  res.status(200).json({ data: results });
};

/**
 * GET /api/ai/features/:fingerprint
 * 获取歌曲的 AI 特征
 */
export const getFeatures = (req: Request, res: Response): void => {
  const fingerprint = req.params.fingerprint as string;

  const features = getFeaturesFromDb(fingerprint);
  if (!features) {
    res.status(404).json({ error: '该歌曲尚未分析' });
    return;
  }

  res.status(200).json({ data: features });
};

/**
 * GET /api/ai/stats
 * 获取 AI 分析统计
 */
export const getStats = (_req: Request, res: Response): void => {
  try {
    const totalSongs = (musio
      .prepare('SELECT COUNT(*) as count FROM allmusics')
      .get() as { count: number }).count;

    const analyzedSongs = (musio
      .prepare('SELECT COUNT(*) as count FROM audio_features')
      .get() as { count: number }).count;

    const moodDistribution = musio
      .prepare('SELECT mood, COUNT(*) as count FROM audio_features GROUP BY mood ORDER BY count DESC')
      .all() as Array<{ mood: string; count: number }>;

    const genreDistribution = musio
      .prepare('SELECT genre, COUNT(*) as count FROM audio_features GROUP BY genre ORDER BY count DESC')
      .all() as Array<{ genre: string; count: number }>;

    const avgBpm = (musio
      .prepare('SELECT AVG(bpm) as avg FROM audio_features')
      .get() as { avg: number | null }).avg ?? 0;

    const avgEnergy = (musio
      .prepare('SELECT AVG(energy) as avg FROM audio_features')
      .get() as { avg: number | null }).avg ?? 0;

    res.status(200).json({
      totalSongs,
      analyzedSongs,
      pendingAnalysis: totalSongs - analyzedSongs,
      analysisProgress: totalSongs > 0 ? Math.round((analyzedSongs / totalSongs) * 100) : 0,
      averageBpm: Math.round(avgBpm * 10) / 10,
      averageEnergy: Math.round(avgEnergy * 1000) / 1000,
      moodDistribution,
      genreDistribution,
      queueStatus: { active: aiTaskQueue.activeCount, pending: aiTaskQueue.pendingCount },
    });
  } catch (err) {
    console.error('获取 AI 统计失败:', err);
    res.status(500).json({ error: '获取统计信息失败' });
  }
};
