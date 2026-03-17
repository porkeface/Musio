import musio from './musio';

// 职责：负责 playlist_songs 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS playlist_songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    playlist_id TEXT NOT NULL,
    song_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(playlist_id, song_id)
  )
`);

console.log('✅ playlist_songs 数据表就绪！');