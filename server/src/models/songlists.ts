import musio from './musio';

// 职责：负责 songlists 表的初始化及初始数据
musio.exec(`
  CREATE TABLE IF NOT EXISTS songlists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    route_to TEXT NOT NULL,
    objects INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// 插入初始测试歌单 (如果表是空的)
const rowCount = musio.prepare('SELECT count(*) as count FROM songlists').get() as { count: number };
if (rowCount.count === 0) {
  const insert = musio.prepare('INSERT INTO songlists (id, name, route_to, objects) VALUES (?, ?, ?, ?)');
  insert.run('default-1', '收藏', '/home/collection', 1);
  insert.run('default-2', '喜欢', '/home/lovesong', 2);
  insert.run('default-3', '合集', '/home/album', 3);
  console.log('✅ 已初始化默认歌单数据');
}

console.log('✅ songlists 数据表就绪！');
