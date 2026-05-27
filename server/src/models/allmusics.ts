import musio from './musio';

// 职责：负责 allmusics 表的初始化
musio.exec(`
  CREATE TABLE IF NOT EXISTS allmusics (
    objects INTEGER DEFAULT 0,
    fingerprint TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    size INTEGER,
    format TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

console.log('✅ allmusics 数据表就绪！');
