import Database from 'better-sqlite3';
import path from 'path';

// 统一管理数据库连接
const dbPath = path.join(__dirname, '../../database/musio.db');
const musio = new Database(dbPath, { verbose: console.log });

export default musio;
