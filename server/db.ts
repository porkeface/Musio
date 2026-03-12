import Database from 'better-sqlite3';
import path from 'path';

// 1. 指定数据库文件的存放路径 (会在 server 目录下生成一个 music.db 文件)
const dbPath = path.join(__dirname, '../server/database/music.db');

// 2. 连接数据库
const db = new Database(dbPath, { verbose: console.log }); // verbose 会在终端打印执行的 SQL 语句，方便调试

// 3. 初始化数据表：如果不存在 musics 表，就自动创建它
db.exec(`
  CREATE TABLE IF NOT EXISTS allmusics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    album TEXT,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    fingerprint TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// 4. 数据库迁移：如果 allmusics 表中不存在 fingerprint 字段，则添加它
try {
  db.exec(`ALTER TABLE allmusics ADD COLUMN fingerprint TEXT`);
} catch (error: any) {
  // 如果字段已存在，SQLite 会报错，我们在这里忽略这个特定的错误
  if (error.message.includes('duplicate column name')) {
    // 字段已存在，无需操作
  } else {
    // 其他错误则打印出来
    console.warn('⚠️ 数据库迁移提醒:', error.message);
  }
}

console.log('📦 SQLite 数据库已连接，数据表就绪！');

export default db;