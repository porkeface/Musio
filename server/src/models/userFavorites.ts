import musio from './musio';

// 职责：负责 user_favorites 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS user_favorites (
    user_id TEXT NOT NULL,
    song_fp TEXT NOT NULL,
    title TEXT NOT NULL,
    objects INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, song_fp)
  )
`);

console.log('✅ user_favorites 数据表就绪！');
