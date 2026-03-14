import db from './db';

// 职责：负责 allmusics 表的初始化
db.exec(`
  CREATE TABLE IF NOT EXISTS allmusics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    fingerprint TEXT UNIQUE, 
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

console.log('✅ allmusics 数据表就绪！');
