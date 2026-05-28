/**
 * audio_features 表的数据访问层
 */
import musio from '../models/musio';
import { AudioFeatures } from './aiAnalysis';

/** 从数据库获取已分析的特征 */
export function getFeaturesFromDb(fingerprint: string): AudioFeatures | null {
  const row = musio
    .prepare('SELECT * FROM audio_features WHERE fingerprint = ?')
    .get(fingerprint) as Record<string, unknown> | undefined;

  if (!row) return null;

  return {
    fingerprint: row.fingerprint as string,
    bpm: row.bpm as number,
    key: row.key as string,
    energy: row.energy as number,
    duration: row.duration as number,
    genre: row.genre as string,
    mood: row.mood as string,
    tags: JSON.parse((row.tags as string) ?? '[]'),
  };
}

/** 将特征保存到数据库 */
export function saveFeaturesToDb(features: AudioFeatures): void {
  musio
    .prepare(`
      INSERT OR REPLACE INTO audio_features
        (fingerprint, bpm, key, energy, duration, genre, mood, tags, analyzed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `)
    .run(
      features.fingerprint,
      features.bpm,
      features.key,
      features.energy,
      features.duration,
      features.genre,
      features.mood,
      JSON.stringify(features.tags),
    );
}

/** 获取所有已分析的特征 */
export function getAllFeatures(): Map<string, AudioFeatures> {
  const rows = musio.prepare('SELECT * FROM audio_features').all() as Array<Record<string, unknown>>;
  const map = new Map<string, AudioFeatures>();

  for (const row of rows) {
    map.set(row.fingerprint as string, {
      fingerprint: row.fingerprint as string,
      bpm: row.bpm as number,
      key: row.key as string,
      energy: row.energy as number,
      duration: row.duration as number,
      genre: row.genre as string,
      mood: row.mood as string,
      tags: JSON.parse((row.tags as string) ?? '[]'),
    });
  }

  return map;
}
