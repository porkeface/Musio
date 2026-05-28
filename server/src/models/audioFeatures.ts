import musio from './musio';

/**
 * 初始化 audio_features 表
 */
musio.exec(`
  CREATE TABLE IF NOT EXISTS audio_features (
    fingerprint TEXT PRIMARY KEY,
    bpm REAL,
    key TEXT,
    energy REAL,
    duration REAL,
    genre TEXT,
    mood TEXT,
    tags TEXT,
    embedding BLOB,
    analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (fingerprint) REFERENCES allmusics(fingerprint)
  );

  CREATE INDEX IF NOT EXISTS idx_features_mood ON audio_features(mood);
  CREATE INDEX IF NOT EXISTS idx_features_genre ON audio_features(genre);
`);

console.log('✅ audio_features 数据表就绪！');
