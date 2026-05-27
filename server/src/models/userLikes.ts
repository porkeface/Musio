import musio from './musio';

// 职责：负责 user_likes 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS user_likes (
    objects INTEGER DEFAULT 0,
    user_id TEXT NOT NULL,
    song_fp TEXT NOT NULL,
    title TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, song_fp)
  )
`);

console.log('✅ user_likes 数据表就绪！');
