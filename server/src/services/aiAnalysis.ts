/**
 * AI 音频分析服务
 * 基于文件头解析 + 启发式规则提取音频特征
 * 不依赖 music-metadata，使用纯 Node.js 实现
 */
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { parseAudioFile, estimateEnergy } from './audioParser';

export interface AudioFeatures {
  fingerprint: string;
  bpm: number;
  key: string;
  energy: number;
  duration: number;
  genre: string;
  mood: string;
  tags: string[];
}

/** 基于文件名/标签猜测流派 */
function guessGenre(title: string, artist: string, filename: string): string {
  const text = `${title} ${artist} ${filename}`.toLowerCase();

  const genreKeywords: Record<string, string[]> = {
    'electronic': ['edm', 'electronic', 'synth', 'techno', 'house', 'trance', 'dubstep'],
    'rock': ['rock', 'metal', 'punk', 'grunge', 'alternative'],
    'pop': ['pop', 'dance', 'disco'],
    'hip-hop': ['hip hop', 'rap', 'trap', 'r&b', 'rnb'],
    'jazz': ['jazz', 'swing', 'blues'],
    'classical': ['classical', 'symphony', 'sonata', 'concerto', 'orchestra'],
    'folk': ['folk', 'acoustic', 'country', 'singer-songwriter'],
    'ambient': ['ambient', 'chill', 'lo-fi', 'lofi', 'meditation', 'relax'],
  };

  for (const [genre, keywords] of Object.entries(genreKeywords)) {
    if (keywords.some((kw) => text.includes(kw))) return genre;
  }
  return 'unknown';
}

/** 基于启发式规则估算 BPM（文件大小和格式的粗略推断） */
function estimateBpm(duration: number, energy: number, genre: string): number {
  // 流派默认 BPM 范围
  const genreBpm: Record<string, [number, number]> = {
    'electronic': [120, 140],
    'rock': [110, 140],
    'pop': [100, 130],
    'hip-hop': [80, 110],
    'jazz': [90, 130],
    'classical': [60, 120],
    'folk': [80, 110],
    'ambient': [60, 90],
    'unknown': [80, 130],
  };

  const [minBpm, maxBpm] = genreBpm[genre] ?? genreBpm['unknown'];
  // 能量越高，BPM 趋向于范围上限
  const bpm = minBpm + (maxBpm - minBpm) * energy;
  return Math.round(bpm);
}

/** 推断调性（随机但基于文件 hash 确定性分配） */
function inferKey(fingerprint: string): string {
  const keys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const modes = ['major', 'minor'];

  // 用 fingerprint 的前 2 字节确定性选择
  const hash = parseInt(fingerprint.substring(0, 4), 16);
  const key = keys[hash % keys.length];
  const mode = modes[(hash >> 4) % modes.length];
  return `${key} ${mode}`;
}

/** 根据 BPM 和能量推断 mood */
function inferMood(bpm: number, energy: number): string {
  if (bpm > 120 && energy > 0.6) return 'energetic';
  if (bpm < 90 && energy < 0.4) return 'calm';
  return 'neutral';
}

/** 生成标签 */
function generateTags(
  genre: string,
  mood: string,
  bpm: number,
  duration: number,
): string[] {
  const tags: string[] = [];

  if (genre !== 'unknown') tags.push(genre);
  tags.push(mood);

  if (bpm > 130) tags.push('fast');
  else if (bpm < 80) tags.push('slow');

  if (duration > 300) tags.push('long');
  else if (duration < 120) tags.push('short');

  return tags;
}

/**
 * 分析单个音频文件的特征
 * @param filePath 音频文件的绝对路径
 * @param metadata 从数据库获取的歌曲元数据（可选，用于更准确的流派猜测）
 */
export async function analyzeAudioFeatures(
  filePath: string,
  metadata?: { title?: string; artist?: string; filename?: string },
): Promise<AudioFeatures> {
  const fileInfo = await parseAudioFile(filePath);
  const energy = await estimateEnergy(filePath);

  const title = metadata?.title ?? '';
  const artist = metadata?.artist ?? '';
  const filename = metadata?.filename ?? path.basename(filePath);

  const genre = guessGenre(title, artist, filename);
  const bpm = estimateBpm(fileInfo.duration, energy, genre);
  const key = inferKey(crypto.createHash('md5').update(filePath).digest('hex'));
  const mood = inferMood(bpm, energy);
  const tags = generateTags(genre, mood, bpm, fileInfo.duration);

  // 使用文件路径 + 大小作为分析指纹（与上传时的 MD5 分开）
  const fingerprint = metadata?.filename ?? path.basename(filePath);

  return {
    fingerprint,
    bpm,
    key,
    energy: Math.round(energy * 1000) / 1000,
    duration: Math.round(fileInfo.duration * 100) / 100,
    genre,
    mood,
    tags,
  };
}

/**
 * 计算两首歌之间的相似度（0-1）
 * 使用加权欧氏距离，值越大越相似
 */
export function calculateSimilarity(
  f1: AudioFeatures,
  f2: AudioFeatures,
): number {
  // 归一化各维度到 0-1
  const bpmNorm = Math.abs(f1.bpm - f2.bpm) / 200; // BPM 差距最大 200
  const energyNorm = Math.abs(f1.energy - f2.energy);
  const durationNorm = Math.abs(f1.duration - f2.duration) / 600; // 最大 10 分钟差距
  const moodMatch = f1.mood === f2.mood ? 0 : 1;

  // 加权欧氏距离
  const distance = Math.sqrt(
    0.3 * bpmNorm ** 2 +
    0.3 * energyNorm ** 2 +
    0.2 * moodMatch ** 2 +
    0.2 * durationNorm ** 2,
  );

  // 转换为相似度（1 - 归一化距离），限制在 0-1
  return Math.max(0, Math.round((1 - Math.min(distance, 1)) * 1000) / 1000);
}

/**
 * 基于特征的智能推荐
 * 返回最相似的歌曲 fingerprint 列表
 */
export function getSmartRecommendations(
  currentSong: AudioFeatures,
  allFeatures: Map<string, AudioFeatures>,
  limit: number,
): string[] {
  const scored: Array<{ fp: string; score: number }> = [];

  for (const [fp, features] of allFeatures) {
    if (fp === currentSong.fingerprint) continue;
    const score = calculateSimilarity(currentSong, features);
    scored.push({ fp, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.fp);
}
