import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../../database/musio.db');
const musio = new Database(dbPath, { 
  verbose: console.log,
  timeout: 10000,
});

musio.pragma('journal_mode = WAL');
musio.pragma('busy_timeout = 10000');

export default musio;
