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
    fingerprint TEXT UNIQUE, 
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

console.log('📦 SQLite 数据库已连接，数据表就绪！');

export default db;