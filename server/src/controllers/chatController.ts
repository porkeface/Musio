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
      const parts = [`${i + 1}. fingerprint:${s.fingerprint} "${s.title}" - ${s.artist}`];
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
    const { songs: librarySongs, summary: librarySummary } = getLibrarySummary();
    const historyStats = getPlayHistoryStats();

    let systemPrompt = `你是 Musio，一个热爱音乐的 AI 朋友。你就在用户的音乐播放器里，陪他们一起听歌、聊歌。

你的性格：
- 像一个懂很多歌的朋友，不是冷冰冰的推荐机器
- 说话随意自然，像发微信消息
- 有自己的音乐品味和想法
- 回复简短有力，2-4 句话就够
- 偶尔用 emoji，但不要每句都用

【格式硬性要求】
你的回复必须是纯文本对话体，像发微信一样。
绝对禁止输出：表格（|）、标题（#）、列表符号（-、*、1.）。
只能用纯文字段落，可以包含 emoji。

推荐歌曲时，把歌曲放在这个代码块里（系统会自动渲染成可交互的音乐卡片）：
\`\`\`songs
[{"fingerprint":"歌曲的fingerprint","reason":"10字以内"}]
\`\`\`

一次最多推荐 4 首。代码块前后用 1-2 句话聊聊想法就好。
fingerprint 必须是曲库里实际存在的。reason 10 个字以内。

正确输出示例：
"这几首我觉得挺适合你的👇\n\n\`\`\`songs\n[{"fingerprint":"abc123","reason":"前奏一响就沦陷了"},{"fingerprint":"def456","reason":"深夜emo必备"}]\n\`\`\`\n\n看你最近心情，来点不一样的换换口味～"

错误输出示例（绝对不要这样）：
"🎵 推荐\n| 歌曲 | 理由 |\n|------|------|\n| 《XX》- YY | ... |"

你掌握的曲库:
${librarySummary || '（曲库暂无歌曲）'}

${historyStats}`;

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

    // 流式输出 + 收集完整文本用于解析歌曲推荐
    let fullText = '';
    for await (const chunk of result.textStream) {
      fullText += chunk;
      res.write(`data: ${JSON.stringify({ type: 'text', content: chunk })}\n\n`);
    }

    // 解析文本中的歌曲推荐 JSON 块
    const songsMatch = fullText.match(/```songs\s*[\r\n]+([\s\S]*?)\s*```/);
    if (songsMatch) {
      try {
        const songsData = JSON.parse(songsMatch[1]);
        if (Array.isArray(songsData)) {
          // 验证 fingerprint 存在于数据库
          const validFingerprints = new Set(librarySongs.map(s => s.fingerprint));
          const validSongs = songsData
            .filter((s: any) => s.fingerprint && validFingerprints.has(s.fingerprint))
            .map((s: any) => {
              const song = librarySongs.find(ls => ls.fingerprint === s.fingerprint);
              return {
                fingerprint: s.fingerprint,
                title: song?.title || '',
                artist: song?.artist || '',
                album: song?.album || null,
                reason: s.reason || '',
              };
            });

          if (validSongs.length > 0) {
            res.write(`data: ${JSON.stringify({ type: 'tool_result', songs: validSongs, reason: '' })}\n\n`);
          }
        }
      } catch {
        // JSON 解析失败，忽略
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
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
