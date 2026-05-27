import musio from './musio';

// 职责：负责 play_history 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS play_history (
    objects INTEGER DEFAULT 0,
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    song_fp TEXT NOT NULL,
    title TEXT NOT NULL,
    played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, song_fp)
  )
`);

// 创建索引以提高查询性能
musio.exec(`
  CREATE INDEX IF NOT EXISTS idx_play_history_user_id ON play_history(user_id)
`);

musio.exec(`
  CREATE INDEX IF NOT EXISTS idx_play_history_played_at ON play_history(played_at)
`);

console.log('✅ play_history 数据表就绪！');
