/**
 * LLM 聊天控制器
 * 提供流式聊天、DJ 解说、自然语言播放列表生成
 */
import { Request, Response } from 'express';
import musio from '../models/musio';
import { streamChat, chat, ChatMessage } from '../services/llmService';

/** 歌曲信息（从数据库查询） */
interface SongInfo {
  fingerprint: string;
  title: string;
  artist: string;
  album: string | null;
  genre?: string;
  mood?: string;
}

/**
 * 获取曲库摘要（用于注入 system prompt）
 * 查询所有歌曲的 title/artist/album 信息
 */
function getLibrarySummary(): { songs: SongInfo[]; summary: string } {
  const songs = musio
    .prepare(`
      SELECT m.fingerprint, m.title, m.artist, m.album, af.genre, af.mood
      FROM allmusics m
      LEFT JOIN audio_features af ON m.fingerprint = af.fingerprint
      ORDER BY m.title
    `)
    .all() as SongInfo[];

  const summary = songs
    .map((s, i) => {
      const parts = [`${i + 1}. "${s.title}" - ${s.artist}`];
      if (s.album) parts.push(`专辑: ${s.album}`);
      if (s.genre && s.genre !== 'unknown') parts.push(`流派: ${s.genre}`);
      if (s.mood && s.mood !== 'unknown') parts.push(`情绪: ${s.mood}`);
      return parts.join(', ');
    })
    .join('\n');

  return { songs, summary };
}

/**
 * 获取播放历史统计
 */
function getPlayHistoryStats(): string {
  try {
    const stats = musio
      .prepare(`
        SELECT COUNT(*) as totalPlays,
               COUNT(DISTINCT song_fp) as uniqueSongs,
               COUNT(DISTINCT user_id) as uniqueUsers
        FROM play_history
      `)
      .get() as { totalPlays: number; uniqueSongs: number; uniqueUsers: number };

    const topSongs = musio
      .prepare(`
        SELECT title, COUNT(*) as playCount
        FROM play_history
        GROUP BY song_fp
        ORDER BY playCount DESC
        LIMIT 5
      `)
      .all() as Array<{ title: string; playCount: number }>;

    let result = `播放统计: 总播放 ${stats.totalPlays} 次, ${stats.uniqueSongs} 首不同歌曲, ${stats.uniqueUsers} 位用户`;

    if (topSongs.length > 0) {
      result += '\n最热门歌曲: ' + topSongs.map((s) => `${s.title}(${s.playCount}次)`).join(', ');
    }

    return result;
  } catch {
    return '播放历史暂无数据';
  }
}

/**
 * POST /api/ai/chat
 * SSE 流式聊天
 */
export const streamChatHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    // 检查 LLM 配置
    if (!process.env.LLM_PROVIDER && !process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'LLM 服务未配置',
        message: '请在服务器 .env 文件中配置 LLM_PROVIDER 和对应的 API KEY',
      });
      return;
    }

    const { messages, context } = req.body as {
      messages: ChatMessage[];
      context?: {
        currentSong?: { title: string; artist: string; album?: string };
        playlist?: Array<{ title: string; artist: string }>;
      };
    };

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: '消息列表不能为空' });
      return;
    }

    // 构建 system prompt
    const { summary: librarySummary } = getLibrarySummary();
    const historyStats = getPlayHistoryStats();

    let systemPrompt = `你是 Musio 音乐播放器的 AI 助手。你可以帮助用户管理音乐库、推荐歌曲、讨论音乐。

曲库中的歌曲列表:
${librarySummary || '（曲库暂无歌曲）'}

${historyStats}

请用友好、专业的语气回答用户问题。如果用户询问推荐，请基于曲库中的歌曲进行推荐。`;

    if (context?.currentSong) {
      systemPrompt += `\n\n当前正在播放: "${context.currentSong.title}" - ${context.currentSong.artist}`;
      if (context.currentSong.album) {
        systemPrompt += ` (专辑: ${context.currentSong.album})`;
      }
    }

    if (context?.playlist && context.playlist.length > 0) {
      systemPrompt += `\n\n当前播放列表: ${context.playlist.map((s) => `"${s.title}" - ${s.artist}`).join(', ')}`;
    }

    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // 调用流式 LLM
    const result = await streamChat(messages, systemPrompt);

    // 使用 AI SDK 的 pipeTextStreamToResponse
    result.pipeTextStreamToResponse(res);

    // 监听客户端断开
    req.on('close', () => {
      // AI SDK 会自动处理 abort
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '聊天服务异常';
    console.error('流式聊天失败:', err);

    // 如果响应头已发送，只能结束
    if (res.headersSent) {
      res.end();
      return;
    }

    res.status(500).json({ error: msg });
  }
};

/**
 * POST /api/ai/dj-commentary
 * DJ 解说 - 为下一首歌生成解说词
 */
export const djCommentaryHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!process.env.LLM_PROVIDER && !process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'LLM 服务未配置',
        message: '请在服务器 .env 文件中配置 LLM_PROVIDER 和对应的 API KEY',
      });
      return;
    }

    const { song, previousSong, playCount } = req.body as {
      song: { title: string; artist: string; album?: string };
      previousSong?: { title: string; artist: string };
      playCount?: number;
    };

    if (!song || !song.title || !song.artist) {
      res.status(400).json({ error: '歌曲信息不完整，需要 title 和 artist' });
      return;
    }

    const systemPrompt = `你是一个音乐电台 DJ，用简短有趣的中文解说介绍下一首歌。
要求：
- 2-3 句话，轻松幽默
- 提到歌曲名、艺术家
- 可以加入一些音乐知识或有趣的评论
- 不要使用 markdown 格式，纯文本即可
- 语气自然，像在和听众聊天`;

    let userPrompt = `下一首歌: "${song.title}" - ${song.artist}`;
    if (song.album) {
      userPrompt += ` (专辑: ${song.album})`;
    }
    if (previousSong) {
      userPrompt += `\n上一首歌: "${previousSong.title}" - ${previousSong.artist}`;
    }
    if (playCount !== undefined) {
      userPrompt += `\n这首歌已经播放了 ${playCount} 次`;
    }

    const commentary = await chat(
      [{ role: 'user', content: userPrompt }],
      systemPrompt,
    );

    res.status(200).json({ commentary: commentary.trim() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'DJ 解说生成失败';
    console.error('DJ 解说失败:', err);
    res.status(500).json({ error: msg });
  }
};

/**
 * POST /api/ai/generate-playlist
 * 自然语言播放列表生成
 */
export const generatePlaylistHandler = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!process.env.LLM_PROVIDER && !process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'LLM 服务未配置',
        message: '请在服务器 .env 文件中配置 LLM_PROVIDER 和对应的 API KEY',
      });
      return;
    }

    const { prompt } = req.body as { prompt: string };

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      res.status(400).json({ error: '请提供播放列表描述' });
      return;
    }

    // 获取曲库详细信息
    const songs = musio
      .prepare(`
        SELECT m.fingerprint, m.title, m.artist, m.album, af.genre, af.mood, af.bpm, af.energy
        FROM allmusics m
        LEFT JOIN audio_features af ON m.fingerprint = af.fingerprint
        ORDER BY m.title
      `)
      .all() as Array<{
        fingerprint: string;
        title: string;
        artist: string;
        album: string | null;
        genre: string | null;
        mood: string | null;
        bpm: number | null;
        energy: number | null;
      }>;

    if (songs.length === 0) {
      res.status(200).json({
        songs: [],
        explanation: '曲库中暂无歌曲，无法生成播放列表。',
      });
      return;
    }

    const libraryList = songs
      .map((s) => {
        const parts = [`fingerprint:${s.fingerprint}`, `"${s.title}"`, s.artist];
        if (s.album) parts.push(`专辑:${s.album}`);
        if (s.genre && s.genre !== 'unknown') parts.push(`流派:${s.genre}`);
        if (s.mood && s.mood !== 'unknown') parts.push(`情绪:${s.mood}`);
        return parts.join(' | ');
      })
      .join('\n');

    const systemPrompt = `你是音乐播放列表生成助手。用户会描述想要的音乐氛围，你需要从给定的曲库中挑选合适的歌曲。

曲库列表（每行格式: fingerprint | 歌名 | 艺术家 | 专辑 | 流派 | 情绪）:
${libraryList}

请根据用户的描述，从曲库中挑选最合适的歌曲。

你必须返回严格的 JSON 格式（不要包含 markdown 代码块标记），格式如下:
{
  "songFingerprints": ["fingerprint1", "fingerprint2", ...],
  "explanation": "选择这些歌曲的原因说明"
}

注意:
- songFingerprints 必须是曲库中实际存在的 fingerprint
- 选择 5-20 首歌曲
- explanation 用中文简要说明选择理由`;

    const result = await chat(
      [{ role: 'user', content: prompt.trim() }],
      systemPrompt,
    );

    // 解析 JSON 响应
    let parsed: { songFingerprints: string[]; explanation: string };
    try {
      // 尝试提取 JSON（处理可能的 markdown 代码块）
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('LLM 返回中未找到 JSON');
      }
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      res.status(500).json({
        error: '解析 LLM 响应失败',
        message: '请重试',
      });
      return;
    }

    // 验证 fingerprint 存在于数据库
    const validFingerprints = new Set(songs.map((s) => s.fingerprint));
    const requestedFingerprints = (parsed.songFingerprints || []).filter((fp) =>
      validFingerprints.has(fp),
    );

    // 查询完整的歌曲信息
    let matchedSongs: SongInfo[] = [];
    if (requestedFingerprints.length > 0) {
      const placeholders = requestedFingerprints.map(() => '?').join(',');
      matchedSongs = musio
        .prepare(
          `SELECT fingerprint, title, artist, album FROM allmusics WHERE fingerprint IN (${placeholders})`,
        )
        .all(...requestedFingerprints) as SongInfo[];
    }

    res.status(200).json({
      songs: matchedSongs,
      explanation: parsed.explanation || '根据您的描述生成的播放列表',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '播放列表生成失败';
    console.error('播放列表生成失败:', err);
    res.status(500).json({ error: msg });
  }
};
