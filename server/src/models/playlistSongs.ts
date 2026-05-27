import musio from './musio';

// 职责：负责 playlist_songs 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS playlist_songs (
    playlist_id TEXT NOT NULL,
    song_fp TEXT NOT NULL,
    title TEXT NOT NULL,
    objects INTEGER DEFAULT 0,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (playlist_id, song_fp)
  )
`);

console.log('✅ playlist_songs 数据表就绪！');
