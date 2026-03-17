import musio from './musio';

// 职责：负责 user_likes 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS user_likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    song_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, song_id)
  )
`);

console.log('✅ user_likes 数据表就绪！');