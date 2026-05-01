/**
 * 歌词工具模块
 * 使用 LRCLIB API 获取 LRC 格式歌词
 * API: https://lrclib.net/docs
 */

export interface LyricLine {
  time: number;      // 时间戳（秒）
  text: string;      // 歌词文本
}

export interface LyricData {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  syncedLyrics: string | null;   // LRC 格式歌词
  plainLyrics: string | null;    // 纯文本歌词
}

/**
 * 解析 LRC 格式歌词为结构化数据
 * 输入: "[00:00.35] Hey Jude, don't make it bad"
 * 输出: { time: 0.35, text: "Hey Jude, don't make it bad" }
 */
export function parseLRC(lrcText: string): LyricLine[] {
  if (!lrcText) return [];

  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]\s*(.*)/g;

  let match;
  while ((match = regex.exec(lrcText)) !== null) {
    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    const ms = parseInt(match[3].padEnd(3, '0'), 10);
    const time = minutes * 60 + seconds + ms / 1000;
    const text = match[4].trim();

    if (text) {
      lines.push({ time, text });
    }
  }

  // 按时间排序
  return lines.sort((a, b) => a.time - b.time);
}

/**
 * 根据当前播放时间获取当前歌词行索引
 */
export function getCurrentLyricIndex(lyrics: LyricLine[], currentTime: number): number {
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (currentTime >= lyrics[i].time) {
      return i;
    }
  }
  return 0;
}

/**
 * 搜索歌词
 * @param trackName 歌曲名
 * @param artistName 艺术家名
 * @param albumName 专辑名（可选）
 * @param duration 时长（可选，秒）
 */
export async function searchLyrics(
  trackName: string,
  artistName: string,
  albumName?: string,
  duration?: number
): Promise<LyricData | null> {
  try {
    // 如果没有 artistName，直接使用搜索 API
    if (!artistName) {
      return await searchLyricsFallback(trackName, '');
    }

    const params = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName
    });

    if (albumName) params.append('album_name', albumName);
    if (duration) params.append('duration', Math.floor(duration).toString());

    const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`);

    if (!response.ok) {
      // 如果精确匹配失败，尝试搜索
      return await searchLyricsFallback(trackName, artistName);
    }

    const data = await response.json();

    // 如果精确匹配没有返回歌词，降级到搜索
    if (!data.syncedLyrics && !data.plainLyrics) {
      return await searchLyricsFallback(trackName, artistName);
    }

    return data;

  } catch (error) {
    console.error('歌词搜索失败:', error);
    return await searchLyricsFallback(trackName, artistName);
  }
}

/**
 * 歌词搜索降级方案：使用搜索 API
 */
async function searchLyricsFallback(
  trackName: string,
  artistName: string
): Promise<LyricData | null> {
  try {
    const query = artistName ? `${trackName} ${artistName}`.trim() : trackName;
    const response = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);

    if (!response.ok) return null;

    const results = await response.json();
    if (results.length > 0) {
      // 优先选择有 syncedLyrics 的结果
      const syncedResult = results.find((r: LyricData) => r.syncedLyrics);
      return syncedResult || results[0];
    }

    return null;

  } catch (error) {
    console.error('歌词搜索降级失败:', error);
    return null;
  }
}

/**
 * 格式化时间戳为 MM:SS 格式
 */
export function formatLyricTime(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);
  return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
}
